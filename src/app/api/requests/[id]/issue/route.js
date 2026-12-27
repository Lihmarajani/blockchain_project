
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes, createHash } from "node:crypto";

import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth/authorization";
import { getBlockchainContract } from "@/lib/blockchain";

export async function POST(request, { params }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  const authentication = await requireRole(token, [
    "ORGANIZATION_ADMIN",
    "ISSUING_OFFICER",
  ]);

  if (!authentication.authorized) {
    return NextResponse.json(
      { success: false, message: authentication.message },
      { status: authentication.status }
    );
  }

  let createdCertificateId = null;
  let blockchainConnection = null;
  let blockchainIssued = false;
  let blockchainHash = null;

  try {
    const { id } = await params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid request ID." },
        { status: 400 }
      );
    }

    const user = authentication.user;

    // Create the certificate in MySQL first.
    const result = await prisma.$transaction(async (tx) => {
      const goodMoralRequest = await tx.goodMoralRequest.findUnique({
        where: { id },
        include: {
          holder: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          certificate: {
            select: {
              id: true,
              certificateNumber: true,
            },
          },
        },
      });

      if (!goodMoralRequest) {
        return {
          error: "Good Moral Certificate request not found.",
          status: 404,
        };
      }

      if (goodMoralRequest.organizationId !== user.organizationId) {
        return {
          error: "You do not have permission to issue this certificate.",
          status: 403,
        };
      }

      if (goodMoralRequest.status !== "APPROVED") {
        return {
          error: "Only approved requests can receive certificates.",
          status: 400,
        };
      }

      if (goodMoralRequest.certificate) {
        return {
          error: "A certificate has already been issued for this request.",
          status: 409,
        };
      }

      const issuedAt = new Date();
      const year = issuedAt.getFullYear();

      const certificateNumber = `GMC-${year}-${randomBytes(4)
        .toString("hex")
        .toUpperCase()}`;

      const verificationCode = randomBytes(16).toString("hex");

      const verificationUrl = new URL(
        `/verify/${verificationCode}`,
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      ).toString();

      const certificateData = JSON.stringify({
        certificateNumber,
        type: "GOOD_MORAL",
        holderName: goodMoralRequest.holder.fullName,
        organizationName: goodMoralRequest.organization.name,
        purpose: goodMoralRequest.purpose,
        issuedAt: issuedAt.toISOString(),
        verificationCode,
      });

      const certificateHash = createHash("sha256")
        .update(certificateData)
        .digest("hex");

      const certificate = await tx.certificate.create({
        data: {
          certificateNumber,
          type: "GOOD_MORAL",
          status: "ACTIVE",
          verificationCode,
          certificateHash,
          qrCodeData: verificationUrl,
          holderId: goodMoralRequest.holderId,
          issuerId: user.id,
          organizationId: goodMoralRequest.organizationId,
          goodMoralRequestId: goodMoralRequest.id,
          issuedAt,
        },
        select: {
          id: true,
          certificateNumber: true,
          type: true,
          status: true,
          certificateHash: true,
          qrCodeData: true,
          issuedAt: true,
        },
      });

      return {
        certificate,
        holderName: goodMoralRequest.holder.fullName,
        organizationName: goodMoralRequest.organization.name,
      };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    createdCertificateId = result.certificate.id;
    blockchainHash = `0x${result.certificate.certificateHash}`;

    // Register the certificate hash on the blockchain.
    blockchainConnection = await getBlockchainContract();

    const blockchainTransaction =
      await blockchainConnection.contract.issueCertificate(blockchainHash);

    const receipt = await blockchainTransaction.wait();

    if (!receipt || receipt.status !== 1) {
      throw new Error("Blockchain registration was not confirmed.");
    }

    blockchainIssued = true;

    // Save the confirmed blockchain transaction in MySQL.
    await prisma.blockchainRecord.create({
      data: {
        certificateId: result.certificate.id,
        action: "ISSUED",
        certificateHash: result.certificate.certificateHash,
        networkName: blockchainConnection.networkName,
        chainId: blockchainConnection.chainId,
        contractAddress: blockchainConnection.contractAddress,
        transactionHash: blockchainTransaction.hash,
        blockNumber: BigInt(receipt.blockNumber),
      },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Good Moral Certificate issued and registered on the blockchain.",
        certificate: result.certificate,
        holderName: result.holderName,
        organizationName: result.organizationName,
        blockchain: {
          networkName: blockchainConnection.networkName,
          chainId: blockchainConnection.chainId,
          contractAddress: blockchainConnection.contractAddress,
          transactionHash: blockchainTransaction.hash,
          blockNumber: receipt.blockNumber,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Certificate issuance error:", error);

    // Compensate for a failed issuance workflow.
    if (createdCertificateId) {
      if (blockchainIssued && blockchainConnection && blockchainHash) {
        try {
          const revokeTransaction =
            await blockchainConnection.contract.revokeCertificate(
              blockchainHash
            );

          await revokeTransaction.wait();

          await prisma.certificate.delete({
            where: { id: createdCertificateId },
          });
        } catch (compensationError) {
          console.error(
            "Blockchain compensation failed. Manual reconciliation is required:",
            compensationError
          );

          return NextResponse.json(
            {
              success: false,
              message:
                "Blockchain registration succeeded, but the issuance workflow could not be completed or automatically reversed. Administrator reconciliation is required.",
            },
            { status: 500 }
          );
        }
      } else {
        try {
          await prisma.certificate.delete({
            where: { id: createdCertificateId },
          });
        } catch (cleanupError) {
          console.error(
            "Certificate cleanup failed:",
            cleanupError
          );
        }
      }
    }

    if (error.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message: "A certificate has already been issued for this request.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Certificate issuance failed. Please check the blockchain connection and try again.",
      },
      { status: 500 }
    );
  }
}
