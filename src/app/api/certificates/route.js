
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.CERTIFICATE_HOLDER,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { success: false, message: authentication.message },
        { status: authentication.status }
      );
    }

    const user = authentication.user;

    const certificates = await prisma.certificate.findMany({
      where: {
        holderId: user.id,
      },
      select: {
        id: true,
        certificateNumber: true,
        type: true,
        status: true,
        issuedAt: true,
        revokedAt: true,
        revokedReason: true,
        organization: {
          select: {
            name: true,
            address: true,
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
      },
      orderBy: {
        issuedAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      certificates,
    });
  } catch (error) {
    console.error("Holder certificates error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve your certificates.",
      },
      { status: 500 }
    );
  }
}
