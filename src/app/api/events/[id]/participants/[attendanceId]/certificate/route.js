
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
    const { id: eventId, attendanceId } = await params;

    if (
      !eventId ||
      typeof eventId !== "string" ||
      !attendanceId ||
      typeof attendanceId !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid event or attendance ID." },
        { status: 400 }
      );
    }

    const user = authentication.user;

    // Create the certificate in MySQL first.
    const result = await prisma.$transaction(async (tx) => {
      const attendance = await tx.eventAttendance.findUnique({
        where: { id: attendanceId },
        include: {
          holder: {
            select: {
              id: true,
              fullName: true,
            },
          },
          event: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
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

      if (!attendance || attendance.eventId !== eventId) {
        return {
          error: "Participant attendance record not found.",
          status: 404,
        };
      }

      if (attendance.event.organizationId !== user.organizationId) {
        return {
          error: "You do not have permission to issue this certificate.",
          status: 403,
        };
      }

      if (attendance.event.status !== "COMPLETED") {
        return {
          error:
            "Certificates can only be issued after the event is completed.",
          status: 400,
        };
      }

      if (attendance.status !== "PRESENT") {
        return {
          error:
            "Only participants marked PRESENT are eligible for certificates.",
          status: 400,
        };
      }

      if (attendance.certificate) {
        return {
          error:
            "A certificate has already been issued for this participant.",
          status: 409,
        };
      }

      const issuedAt = new Date();
      const year = issuedAt.getFullYear();

      const certificateNumber = `EPC-${year}-${randomBytes(4)
        .toString("hex")
        .toUpperCase()}`;

      const verificationCode = randomBytes(16).toString("hex");

      const verificationUrl = new URL(
        `/verify/${verificationCode}`,
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      ).toString();

      const certificateData = JSON.stringify({
        certificateNumber,
        type: "EVENT_PARTICIPATION",
        holderName: attendance.holder.fullName,
        organizationName: attendance.event.organization.name,
        eventTitle: attendance.event.title,
        eventVenue: attendance.event.venue,
        eventStartsAt: attendance.event.startsAt.toISOString(),
        eventEndsAt: attendance.event.endsAt?.toISOString() || null,
        issuedAt: issuedAt.toISOString(),
        verificationCode,
      });

      const certificateHash = createHash("sha256")
        .update(certificateData)
        .digest("hex");

      const certificate = await tx.certificate.create({
        data: {
          certificateNumber,
          type: "EVENT_PARTICIPATION",
          status: "ACTIVE",
          verificationCode,
          certificateHash,
          qrCodeData: verificationUrl,
          holderId: attendance.holderId,
          issuerId: user.id,
          organizationId: attendance.event.organizationId,
          attendanceId: attendance.id,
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
        holderName: attendance.holder.fullName,
        eventTitle: attendance.event.title,
        organizationName: attendance.event.organization.name,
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
          "Event Participation Certificate issued and registered on the blockchain.",
        certificate: result.certificate,
        holderName: result.holderName,
        eventTitle: result.eventTitle,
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
    console.error("Event certificate issuance error:", error);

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
          message:
            "A certificate has already been issued for this participant.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Event certificate issuance failed. Please check the blockchain connection and try again.",
      },
      { status: 500 }
    );
  }
}
