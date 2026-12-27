
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

export async function POST(request) {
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

    if (!user.organizationId) {
      return NextResponse.json(
        { message: "Your account is not connected to an organization." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";
    const venue =
      typeof body.venue === "string" ? body.venue.trim() : "";
    const startsAt =
      typeof body.startsAt === "string" ? body.startsAt.trim() : "";
    const endsAt =
      typeof body.endsAt === "string" && body.endsAt.trim()
        ? body.endsAt.trim()
        : null;

    if (!title || !venue || !startsAt) {
      return NextResponse.json(
        { message: "Event title, venue, and start date are required." },
        { status: 400 }
      );
    }

    if (title.length < 3 || title.length > 200) {
      return NextResponse.json(
        { message: "Event title must be between 3 and 200 characters." },
        { status: 400 }
      );
    }

    if (venue.length < 3 || venue.length > 255) {
      return NextResponse.json(
        { message: "Event venue must be between 3 and 255 characters." },
        { status: 400 }
      );
    }

    if (description.length > 2000) {
      return NextResponse.json(
        { message: "Event description cannot exceed 2000 characters." },
        { status: 400 }
      );
    }

    const startDate = new Date(startsAt);
    const endDate = endsAt ? new Date(endsAt) : null;

    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { message: "Please provide a valid event start date." },
        { status: 400 }
      );
    }

    if (endDate && Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { message: "Please provide a valid event end date." },
        { status: 400 }
      );
    }

    if (endDate && endDate <= startDate) {
      return NextResponse.json(
        { message: "Event end date must be later than its start date." },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findFirst({
      where: {
        id: user.organizationId,
        status: "APPROVED",
      },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Your organization is not currently approved." },
        { status: 403 }
      );
    }

    const event = await prisma.event.create({
      data: {
        title,
        description: description || null,
        venue,
        startsAt: startDate,
        endsAt: endDate,
        status: "DRAFT",
        organizationId: organization.id,
        createdById: user.id,
      },
      select: {
        id: true,
        title: true,
        description: true,
        venue: true,
        startsAt: true,
        endsAt: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      { message: "Event created successfully.", event },
      { status: 201 }
    );
  } catch (error) {
    console.error("Event creation error:", error);

    return NextResponse.json(
      { message: "Unable to create the event." },
      { status: 500 }
    );
  }
}
