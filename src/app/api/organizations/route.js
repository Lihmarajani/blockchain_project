
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth/authorization";

const VALID_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

export async function GET(request) {
  // Read cookies outside try/catch so Next.js can handle
  // its prerendering control signal correctly.
  const token = request.cookies.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      "PLATFORM_ADMIN",
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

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
        { message: "Invalid organization status filter." },
        { status: 400 }
      );
    }

    const where = {
      ...(requestedStatus !== "ALL" && {
        status: requestedStatus,
      }),

      ...(search && {
        OR: [
          {
            name: {
              contains: search,
            },
          },
          {
            email: {
              contains: search,
            },
          },
        ],
      }),
    };

    const [
      organizations,
      totalOrganizations,
      statusCounts,
    ] = await prisma.$transaction([
      prisma.organization.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          address: true,
          contactNo: true,
          website: true,
          status: true,
          createdAt: true,
          updatedAt: true,

          users: {
            where: {
              role: "ORGANIZATION_ADMIN",
            },
            select: {
              id: true,
              fullName: true,
              email: true,
              status: true,
            },
            take: 1,
          },

          _count: {
            select: {
              users: true,
            },
          },
        },
      }),

      prisma.organization.count({
        where,
      }),

      prisma.organization.groupBy({
        by: ["status"],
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
      SUSPENDED: 0,
    };

    for (const item of statusCounts) {
      counts[item.status] = item._count._all;
      counts.ALL += item._count._all;
    }

    return NextResponse.json(
      {
        message: "Organizations retrieved successfully.",
        organizations,
        pagination: {
          page,
          limit,
          total: totalOrganizations,
          totalPages: Math.ceil(totalOrganizations / limit),
        },
        counts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Organization listing error:", error);

    return NextResponse.json(
      {
        message: "Unable to retrieve organizations.",
      },
      { status: 500 }
    );
  }
}
