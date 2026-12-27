
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import prisma from "@/lib/prisma";
import {
  requireRole,
  requireOrganizationAccess,
  USER_ROLES,
} from "@/lib/auth/authorization";
import { getBlockchainContract } from "@/lib/blockchain";

export async function POST(request, { params }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.ORGANIZATION_ADMIN,
      USER_ROLES.ISSUING_OFFICER,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        {
          success: false,
          message: authentication.message,
        },
        { status: authentication.status }
      );
    }

    const { id } = await params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        {
          success: false,
          message: "A valid certificate ID is required.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const reason =
      typeof body.reason === "string" ? body.reason.trim() : "";

    if (reason.length < 10 || reason.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The revocation reason must contain 10 to 2,000 characters.",
        },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      select: {
        id: true,
        certificateNumber: true,
        certificateHash: true,
        status: true,
        revokedAt: true,
        revokedReason: true,
        organizationId: true,
        blockchainRecords: {
          where: {
            action: "REVOKED",
          },
          select: {
            transactionHash: true,
            blockNumber: true,
          },
          take: 1,
        },
      },
    });

    if (!certificate) {
      return NextResponse.json(
        {
          success: false,
          message: "Certificate not found.",
        },
        { status: 404 }
      );
    }

    const user = authentication.user;

    if (
      !requireOrganizationAccess(user, certificate.organizationId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You are not authorized to revoke this certificate.",
        },
        { status: 403 }
      );
    }

    if (
      certificate.status !== "ACTIVE" &&
      certificate.status !== "REVOKED"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This certificate cannot be revoked.",
        },
        { status: 409 }
      );
    }

    if (!/^[a-fA-F0-9]{64}$/.test(certificate.certificateHash)) {
      return NextResponse.json(
        {
          success: false,
          message: "The certificate has an invalid blockchain hash.",
        },
        { status: 422 }
      );
    }

    // Avoid creating duplicate blockchain revocation records.
    if (certificate.blockchainRecords.length > 0) {
      return NextResponse.json({
        success: true,
        message: "The certificate is already revoked on the blockchain.",
        certificate: {
          id: certificate.id,
          certificateNumber: certificate.certificateNumber,
          status: "REVOKED",
          revokedAt: certificate.revokedAt,
          revokedReason: certificate.revokedReason,
        },
        blockchain: {
          revoked: true,
          transactionHash:
            certificate.blockchainRecords[0].transactionHash,
          blockNumber:
            certificate.blockchainRecords[0].blockNumber?.toString() ||
            null,
        },
      });
    }

    const blockchainConnection = await getBlockchainContract();
    const blockchainHash = `0x${certificate.certificateHash}`;

    // Check the current blockchain status before submitting a transaction.
    const blockchainResult =
      await blockchainConnection.contract.verifyCertificate(
        blockchainHash
      );

    if (!blockchainResult.exists) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This certificate is not registered on the configured blockchain and cannot be revoked there.",
        },
        { status: 409 }
      );
    }

    let transactionHash = null;
    let blockNumber = null;

    if (!blockchainResult.revoked) {
      const transaction =
        await blockchainConnection.contract.revokeCertificate(
          blockchainHash
        );

      const receipt = await transaction.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error("Blockchain revocation was not confirmed.");
      }

      transactionHash = transaction.hash;
      blockNumber = receipt.blockNumber;

      // Save the confirmed blockchain revocation.
      await prisma.blockchainRecord.create({
        data: {
          certificateId: certificate.id,
          action: "REVOKED",
          certificateHash: certificate.certificateHash,
          networkName: blockchainConnection.networkName,
          chainId: blockchainConnection.chainId,
          contractAddress: blockchainConnection.contractAddress,
          transactionHash,
          blockNumber: BigInt(blockNumber),
        },
      });
    }

    // Update MySQL only after confirming the blockchain status.
    const revocationDate = certificate.revokedAt || new Date();
    const revocationReason = certificate.revokedReason || reason;

    if (certificate.status === "ACTIVE") {
      const updateResult = await prisma.certificate.updateMany({
        where: {
          id: certificate.id,
          organizationId: certificate.organizationId,
          status: "ACTIVE",
        },
        data: {
          status: "REVOKED",
          revokedAt: revocationDate,
          revokedReason: revocationReason,
        },
      });

      if (updateResult.count === 0) {
        return NextResponse.json(
          {
            success: false,
            message:
              "The blockchain revocation succeeded, but the database status changed. Manual reconciliation may be required.",
            blockchain: {
              revoked: true,
              transactionHash,
              blockNumber,
            },
          },
          { status: 409 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message:
        "Certificate revocation is confirmed on the blockchain and in the system.",
      certificate: {
        id: certificate.id,
        certificateNumber: certificate.certificateNumber,
        status: "REVOKED",
        revokedAt: revocationDate,
        revokedReason: revocationReason,
      },
      blockchain: {
        verified: true,
        revoked: true,
        networkName: blockchainConnection.networkName,
        chainId: blockchainConnection.chainId,
        contractAddress: blockchainConnection.contractAddress,
        transactionHash,
        blockNumber,
      },
    });
  } catch (error) {
    console.error("Certificate revocation error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to complete blockchain certificate revocation. Check the blockchain connection and try again.",
      },
      { status: 500 }
    );
  }
}
