
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

const VALID_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

export async function GET(request) {
  const token = request.cookies.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.PLATFORM_ADMIN,
      USER_ROLES.ORGANIZATION_ADMIN,
      USER_ROLES.ISSUING_OFFICER,
      USER_ROLES.CERTIFICATE_HOLDER,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const user = authentication.user;
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const requestedStatus = searchParams.get("status") || "ALL";

    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(searchParams.get("limit") || "10", 10) || 10
      )
    );

    if (
      requestedStatus !== "ALL" &&
      !VALID_STATUSES.includes(requestedStatus)
    ) {
      return NextResponse.json(
        { message: "Invalid request status filter." },
        { status: 400 }
      );
    }

    const where = {
      ...(user.role === USER_ROLES.CERTIFICATE_HOLDER && {
        holderId: user.id,
      }),

      ...(
        user.role === USER_ROLES.ORGANIZATION_ADMIN ||
        user.role === USER_ROLES.ISSUING_OFFICER
      ) && {
        organizationId: user.organizationId,
      },

      ...(requestedStatus !== "ALL" && {
        status: requestedStatus,
      }),

      ...(search && {
        OR: [
          {
            requestNumber: {
              contains: search,
            },
          },
          {
            holder: {
              fullName: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    const [requests, totalRequests, statusCounts] =
      await prisma.$transaction([
        prisma.goodMoralRequest.findMany({
          where,
          orderBy: {
            createdAt: "desc",
          },
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            requestNumber: true,
            purpose: true,
            status: true,
            remarks: true,
            reviewedAt: true,
            createdAt: true,
            updatedAt: true,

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

            reviewedBy: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        }),

        prisma.goodMoralRequest.count({
          where,
        }),

        prisma.goodMoralRequest.groupBy({
          by: ["status"],
          where: {
            ...(user.role === USER_ROLES.CERTIFICATE_HOLDER && {
              holderId: user.id,
            }),

            ...(
              user.role === USER_ROLES.ORGANIZATION_ADMIN ||
              user.role === USER_ROLES.ISSUING_OFFICER
            ) && {
              organizationId: user.organizationId,
            },
          },
          _count: {
            _all: true,
          },
        }),
      ]);

    const counts = {
      ALL: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };

    for (const item of statusCounts) {
      counts[item.status] = item._count._all;
      counts.ALL += item._count._all;
    }

    return NextResponse.json(
      {
        message: "Certificate requests retrieved successfully.",
        requests,
        pagination: {
          page,
          limit,
          total: totalRequests,
          totalPages: Math.ceil(totalRequests / limit),
        },
        counts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Certificate request listing error:", error);

    return NextResponse.json(
      {
        message: "Unable to retrieve certificate requests.",
      },
      { status: 500 }
    );
  }
}
