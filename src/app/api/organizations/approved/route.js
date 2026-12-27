
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth/authorization";

export async function GET() {
  // Read cookies outside try/catch for Next.js prerendering.
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      "CERTIFICATE_HOLDER",
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const organizations = await prisma.organization.findMany({
      where: {
        status: "APPROVED",
      },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        address: true,
      },
    });

    return NextResponse.json(
      {
        message: "Approved organizations retrieved successfully.",
        organizations,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Approved organization listing error:", error);

    return NextResponse.json(
      {
        message: "Unable to retrieve approved organizations.",
      },
      { status: 500 }
    );
  }
}
