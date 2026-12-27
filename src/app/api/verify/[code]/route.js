
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { getBlockchainContract } from "@/lib/blockchain";

export async function GET(request, { params }) {
  try {
    const { code } = await params;

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        {
          success: false,
          result: "INVALID",
          message: "A verification code is required.",
        },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.findUnique({
      where: {
        verificationCode: code,
      },
      select: {
        id: true,
        certificateNumber: true,
        type: true,
        status: true,
        certificateHash: true,
        issuedAt: true,
        revokedAt: true,
        revokedReason: true,
        holder: {
          select: {
            fullName: true,
          },
        },
        organization: {
          select: {
            name: true,
            address: true,
          },
        },
        issuer: {
          select: {
            fullName: true,
          },
        },
        goodMoralRequest: {
          select: {
            purpose: true,
          },
        },
        attendance: {
          select: {
            event: {
              select: {
                title: true,
                venue: true,
                startsAt: true,
                endsAt: true,
              },
            },
          },
        },
        blockchainRecords: {
          where: {
            action: "ISSUED",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            transactionHash: true,
            blockNumber: true,
            networkName: true,
            chainId: true,
            contractAddress: true,
            createdAt: true,
          },
        },
      },
    });

    if (!certificate) {
      await prisma.verificationLog.create({
        data: {
          searchedIdentifier: code,
          result: "INVALID",
        },
      });

      return NextResponse.json({
        success: true,
        result: "INVALID",
        message: "Certificate not found. The verification code is invalid.",
      });
    }

    // Validate the stored SHA-256 hash before querying the contract.
    if (
      typeof certificate.certificateHash !== "string" ||
      !/^[a-fA-F0-9]{64}$/.test(certificate.certificateHash)
    ) {
      return NextResponse.json(
        {
          success: false,
          result: "INVALID",
          message: "The certificate contains an invalid verification hash.",
        },
        { status: 422 }
      );
    }

    // Verify the certificate hash against the smart contract.
    const blockchainConnection = await getBlockchainContract();

    const blockchainHash = `0x${certificate.certificateHash}`;

    const blockchainResult =
      await blockchainConnection.contract.verifyCertificate(
        blockchainHash
      );

    if (!blockchainResult.exists) {
      await prisma.verificationLog.create({
        data: {
          searchedIdentifier: code,
          result: "INVALID",
          certificateId: certificate.id,
        },
      });

      return NextResponse.json({
        success: true,
        result: "INVALID",
        message:
          "The certificate exists in the system but its hash is not registered on the blockchain.",
        blockchain: {
          verified: false,
          exists: false,
          networkName: blockchainConnection.networkName,
          chainId: blockchainConnection.chainId,
        },
      });
    }

    // A certificate is treated as revoked if either record reports revocation.
    const isRevoked =
      certificate.status === "REVOKED" || blockchainResult.revoked;

    const result = isRevoked ? "REVOKED" : "VALID";

    await prisma.verificationLog.create({
      data: {
        searchedIdentifier: code,
        result,
        certificateId: certificate.id,
      },
    });

    const event = certificate.attendance?.event || null;
    const issuanceRecord = certificate.blockchainRecords[0] || null;

    return NextResponse.json({
      success: true,
      result,
      message: isRevoked
        ? "This certificate has been revoked and is no longer valid."
        : "This certificate's hash is registered on the blockchain and its status is active.",
      certificate: {
        certificateNumber: certificate.certificateNumber,
        type: certificate.type,
        holderName: certificate.holder.fullName,
        organizationName: certificate.organization.name,
        organizationAddress: certificate.organization.address,
        issuerName: certificate.issuer.fullName,
        purpose: certificate.goodMoralRequest?.purpose || null,
        event: event
          ? {
              title: event.title,
              venue: event.venue,
              startsAt: event.startsAt,
              endsAt: event.endsAt,
            }
          : null,
        issuedAt: certificate.issuedAt,
        revokedAt: certificate.revokedAt,
        revokedReason: certificate.revokedReason,
      },
      blockchain: {
        verified: true,
        exists: blockchainResult.exists,
        revoked: blockchainResult.revoked,
        issuer: blockchainResult.issuer,
        networkName: blockchainConnection.networkName,
        chainId: blockchainConnection.chainId,
        contractAddress: blockchainConnection.contractAddress,
        transactionHash: issuanceRecord?.transactionHash || null,
        blockNumber: issuanceRecord?.blockNumber?.toString() || null,
      },
    });
  } catch (error) {
    console.error("Certificate verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to complete certificate verification. The blockchain connection may be unavailable.",
      },
      { status: 503 }
    );
  }
}
