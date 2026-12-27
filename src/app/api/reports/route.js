
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import prisma from "@/lib/prisma";
import {
  requireRole,
  USER_ROLES,
} from "@/lib/auth/authorization";

export const instant = false;

export async function GET(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.PLATFORM_ADMIN,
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

    const user = authentication.user;
    const { searchParams } = new URL(request.url);

    const startDateValue = searchParams.get("startDate");
    const endDateValue = searchParams.get("endDate");
    const type = searchParams.get("type");
    const status = searchParams.get("status");
    const requestedOrganizationId =
      searchParams.get("organizationId");

    const allowedTypes = [
      "GOOD_MORAL",
      "EVENT_PARTICIPATION",
    ];

    const allowedStatuses = ["ACTIVE", "REVOKED"];

    if (type && !allowedTypes.includes(type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid certificate type filter.",
        },
        { status: 400 }
      );
    }

    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid certificate status filter.",
        },
        { status: 400 }
      );
    }

    const startDate = startDateValue
      ? new Date(startDateValue)
      : null;

    const endDate = endDateValue
      ? new Date(endDateValue)
      : null;

    if (
      (startDate && Number.isNaN(startDate.getTime())) ||
      (endDate && Number.isNaN(endDate.getTime()))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid date filter.",
        },
        { status: 400 }
      );
    }

    if (startDate && endDate && startDate > endDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Start date cannot be later than end date.",
        },
        { status: 400 }
      );
    }

    const organizationId =
      user.role === USER_ROLES.PLATFORM_ADMIN
        ? requestedOrganizationId || undefined
        : user.organizationId;

    if (
      user.role !== USER_ROLES.PLATFORM_ADMIN &&
      requestedOrganizationId &&
      requestedOrganizationId !== user.organizationId
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You are not authorized to view reports for this organization.",
        },
        { status: 403 }
      );
    }

    const certificateWhere = {
      ...(organizationId ? { organizationId } : {}),
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(startDate || endDate
        ? {
            issuedAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate
                ? {
                    lt: new Date(
                      endDate.getFullYear(),
                      endDate.getMonth(),
                      endDate.getDate() + 1
                    ),
                  }
                : {}),
            },
          }
        : {}),
    };

    const verificationWhere = {
      ...(organizationId
        ? {
            certificate: {
              organizationId,
            },
          }
        : {}),
      ...(startDate || endDate
        ? {
            verifiedAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate
                ? {
                    lt: new Date(
                      endDate.getFullYear(),
                      endDate.getMonth(),
                      endDate.getDate() + 1
                    ),
                  }
                : {}),
            },
          }
        : {}),
    };

    const blockchainWhere = {
      ...(organizationId
        ? {
            certificate: {
              organizationId,
            },
          }
        : {}),
      ...(startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate
                ? {
                    lt: new Date(
                      endDate.getFullYear(),
                      endDate.getMonth(),
                      endDate.getDate() + 1
                    ),
                  }
                : {}),
            },
          }
        : {}),
    };

    const [
      totalCertificates,
      goodMoralCertificates,
      eventCertificates,
      activeCertificates,
      revokedCertificates,
      validVerifications,
      revokedVerifications,
      invalidVerifications,
      issuedBlockchainRecords,
      revokedBlockchainRecords,
      recentCertificates,
    ] = await Promise.all([
      prisma.certificate.count({
        where: certificateWhere,
      }),

      prisma.certificate.count({
        where: {
          ...certificateWhere,
          type: "GOOD_MORAL",
        },
      }),

      prisma.certificate.count({
        where: {
          ...certificateWhere,
          type: "EVENT_PARTICIPATION",
        },
      }),

      prisma.certificate.count({
        where: {
          ...certificateWhere,
          status: "ACTIVE",
        },
      }),

      prisma.certificate.count({
        where: {
          ...certificateWhere,
          status: "REVOKED",
        },
      }),

      prisma.verificationLog.count({
        where: {
          ...verificationWhere,
          result: "VALID",
        },
      }),

      prisma.verificationLog.count({
        where: {
          ...verificationWhere,
          result: "REVOKED",
        },
      }),

      prisma.verificationLog.count({
        where: {
          ...verificationWhere,
          result: "INVALID",
        },
      }),

      prisma.blockchainRecord.count({
        where: {
          ...blockchainWhere,
          action: "ISSUED",
        },
      }),

      prisma.blockchainRecord.count({
        where: {
          ...blockchainWhere,
          action: "REVOKED",
        },
      }),

      prisma.certificate.findMany({
        where: certificateWhere,
        orderBy: {
          issuedAt: "desc",
        },
        take: 10,
        select: {
          id: true,
          certificateNumber: true,
          type: true,
          status: true,
          issuedAt: true,
          revokedAt: true,
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          holder: {
            select: {
              fullName: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      filters: {
        organizationId: organizationId || null,
        startDate: startDateValue || null,
        endDate: endDateValue || null,
        type: type || null,
        status: status || null,
      },
      summary: {
        certificates: {
          total: totalCertificates,
          goodMoral: goodMoralCertificates,
          eventParticipation: eventCertificates,
          active: activeCertificates,
          revoked: revokedCertificates,
        },
        verifications: {
          total:
            validVerifications +
            revokedVerifications +
            invalidVerifications,
          valid: validVerifications,
          revoked: revokedVerifications,
          invalid: invalidVerifications,
        },
        blockchain: {
          issued: issuedBlockchainRecords,
          revoked: revokedBlockchainRecords,
          total:
            issuedBlockchainRecords +
            revokedBlockchainRecords,
        },
      },
      recentCertificates,
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve reports.",
      },
      { status: 500 }
    );
  }
}
