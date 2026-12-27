
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

function generateRequestNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const randomCode = randomBytes(4).toString("hex").toUpperCase();

  return `GMC-${year}-${randomCode}`;
}

export async function POST(request) {
  // Read the session cookie outside the try/catch.
  const token = request.cookies.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.CERTIFICATE_HOLDER,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const body = await request.json();

    const organizationId =
      typeof body.organizationId === "string"
        ? body.organizationId.trim()
        : "";

    const purpose =
      typeof body.purpose === "string"
        ? body.purpose.trim()
        : "";

    if (!organizationId || !purpose) {
      return NextResponse.json(
        {
          message: "Organization and request purpose are required.",
        },
        { status: 400 }
      );
    }

    if (purpose.length < 10 || purpose.length > 1000) {
      return NextResponse.json(
        {
          message: "The request purpose must be between 10 and 1000 characters.",
        },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findFirst({
      where: {
        id: organizationId,
        status: "APPROVED",
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        {
          message: "The selected organization is not available for requests.",
        },
        { status: 400 }
      );
    }

    const createdRequest = await prisma.goodMoralRequest.create({
      data: {
        requestNumber: generateRequestNumber(),
        purpose,
        status: "PENDING",
        holderId: authentication.user.id,
        organizationId: organization.id,
      },
      select: {
        id: true,
        requestNumber: true,
        purpose: true,
        status: true,
        createdAt: true,
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Good Moral Certificate request submitted successfully.",
        request: createdRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Good Moral request submission error:", error);

    return NextResponse.json(
      {
        message: "Unable to submit the certificate request.",
      },
      { status: 500 }
    );
  }
}
