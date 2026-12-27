
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

const ACTIVATION_DURATION = 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

// Retrieve event participants or search existing active Certificate Holders.
export async function GET(request, { params }) {
  const token = request.cookies.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.ORGANIZATION_ADMIN,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const user = authentication.user;
    const { id: eventId } = await params;

    if (!user.organizationId) {
      return NextResponse.json(
        { message: "Your account is not connected to an organization." },
        { status: 403 }
      );
    }

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: user.organizationId,
      },
      select: {
        id: true,
        title: true,
        status: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { message: "Event not found or access denied." },
        { status: 404 }
      );
    }

    const searchParams = new URL(request.url).searchParams;
    const search = (searchParams.get("q") || "").trim();

    // Search existing active Certificate Holders.
    if (search.length > 0) {
      if (search.length < 2) {
        return NextResponse.json({ holders: [] });
      }

      const holders = await prisma.user.findMany({
        where: {
          role: USER_ROLES.CERTIFICATE_HOLDER,
          status: "ACTIVE",
          OR: [
            {
              fullName: {
                contains: search,
              },
            },
            {
              email: {
                contains: search,
              },
            },
          ],
          eventAttendances: {
            none: {
              eventId,
            },
          },
        },
        select: {
          id: true,
          fullName: true,
          email: true,
        },
        orderBy: {
          fullName: "asc",
        },
        take: 20,
      });

      return NextResponse.json({ holders });
    }

    // Retrieve the existing participant records for this event.
    const participants = await prisma.eventAttendance.findMany({
      where: {
        eventId,
      },
      include: {
        holder: {
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true,
          },
        },
        confirmedBy: {
          select: {
            fullName: true,
          },
        },
        certificate: {
          select: {
            id: true,
            certificateNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      event,
      participants,
      totalParticipants: participants.length,
    });
  } catch (error) {
    console.error("Event participant retrieval error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve event participants." },
      { status: 500 }
    );
  }
}

// Add an existing holder or register a new holder.
export async function POST(request, { params }) {
  const token = request.cookies.get("cert_session")?.value;

  try {
    const authentication = await requireRole(token, [
      USER_ROLES.ORGANIZATION_ADMIN,
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const user = authentication.user;
    const { id: eventId } = await params;

    if (!user.organizationId) {
      return NextResponse.json(
        { message: "Your account is not connected to an organization." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: user.organizationId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { message: "Event not found or access denied." },
        { status: 404 }
      );
    }

    if (!["DRAFT", "PUBLISHED"].includes(event.status)) {
      return NextResponse.json(
        {
          message:
            "Participants cannot be added to completed or cancelled events.",
        },
        { status: 400 }
      );
    }

    // Add an existing Certificate Holder.
    if (body.holderId) {
      if (typeof body.holderId !== "string") {
        return NextResponse.json(
          { message: "Invalid certificate holder." },
          { status: 400 }
        );
      }

      const holder = await prisma.user.findFirst({
        where: {
          id: body.holderId,
          role: USER_ROLES.CERTIFICATE_HOLDER,
          status: "ACTIVE",
        },
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      });

      if (!holder) {
        return NextResponse.json(
          { message: "Active certificate holder not found." },
          { status: 404 }
        );
      }

      const attendance = await prisma.eventAttendance.create({
        data: {
          eventId,
          holderId: holder.id,
          status: "REGISTERED",
        },
        select: {
          id: true,
          status: true,
          holder: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      });

      return NextResponse.json(
        {
          message: "Certificate holder added to the event successfully.",
          attendance,
        },
        { status: 201 }
      );
    }

    // Register a new Certificate Holder.
    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    if (fullName.length < 2 || fullName.length > 150) {
      return NextResponse.json(
        { message: "Full name must be between 2 and 150 characters." },
        { status: 400 }
      );
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { message: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          message:
            "An account with this email already exists. Select the existing Certificate Holder instead.",
        },
        { status: 409 }
      );
    }

    const activationToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(activationToken);
    const expiresAt = new Date(Date.now() + ACTIVATION_DURATION);

    // The random temporary password is never disclosed.
    const temporaryPassword = randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    const result = await prisma.$transaction(async (tx) => {
      const holder = await tx.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          role: USER_ROLES.CERTIFICATE_HOLDER,
          status: "INACTIVE",
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
        },
      });

      await tx.accountActivationToken.create({
        data: {
          tokenHash,
          userId: holder.id,
          expiresAt,
        },
      });

      const attendance = await tx.eventAttendance.create({
        data: {
          eventId,
          holderId: holder.id,
          status: "REGISTERED",
        },
        select: {
          id: true,
          status: true,
        },
      });

      return { holder, attendance };
    });

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

    const activationUrl =
      `${baseUrl}/activate-account?token=${activationToken}`;

    return NextResponse.json(
      {
        message:
          "Certificate Holder registered and added to the event. Share the activation link with the holder.",
        holder: result.holder,
        attendance: result.attendance,
        activationUrl,
        activationExpiresAt: expiresAt,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        {
          message: "This email or event registration already exists.",
        },
        { status: 409 }
      );
    }

    console.error("Event participant registration error:", error);

    return NextResponse.json(
      { message: "Unable to register or add the participant." },
      { status: 500 }
    );
  }
}
