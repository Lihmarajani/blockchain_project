
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/authorization";
import prisma from "@/lib/prisma";

const ALLOWED_STATUSES = [
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

export async function PATCH(request, { params }) {
  // Read cookies outside try/catch to avoid catching
  // Next.js runtime and prerendering control signals.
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

    const { id } = await params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { message: "A valid organization ID is required." },
        { status: 400 }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const status =
      typeof body?.status === "string"
        ? body.status.toUpperCase()
        : "";

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          message:
            "Invalid status. Use APPROVED, REJECTED, or SUSPENDED.",
        },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found." },
        { status: 404 }
      );
    }

    // Prevent invalid status transitions.
    if (
      status === "APPROVED" &&
      organization.status !== "PENDING" &&
      organization.status !== "SUSPENDED"
    ) {
      return NextResponse.json(
        {
          message:
            "Only pending or suspended organizations can be approved.",
        },
        { status: 409 }
      );
    }

    if (
      status === "REJECTED" &&
      organization.status !== "PENDING"
    ) {
      return NextResponse.json(
        {
          message:
            "Only pending organizations can be rejected.",
        },
        { status: 409 }
      );
    }

    if (
      status === "SUSPENDED" &&
      organization.status !== "APPROVED"
    ) {
      return NextResponse.json(
        {
          message:
            "Only approved organizations can be suspended.",
        },
        { status: 409 }
      );
    }

    const updatedOrganization =
      await prisma.organization.update({
        where: { id },
        data: { status },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          updatedAt: true,
        },
      });

    return NextResponse.json(
      {
        message: `Organization ${status.toLowerCase()} successfully.`,
        organization: updatedOrganization,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Organization status update error:", error);

    return NextResponse.json(
      { message: "Unable to update organization status." },
      { status: 500 }
    );
  }
}
