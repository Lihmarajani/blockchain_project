
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

const ALLOWED_TRANSITIONS = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export async function PATCH(request, { params }) {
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
    const { id } = await params;

    if (!user.organizationId) {
      return NextResponse.json(
        { message: "Your account is not connected to an organization." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const event = await prisma.event.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
      },
    });

    if (!event) {
      return NextResponse.json(
        { message: "Event not found or access denied." },
        { status: 404 }
      );
    }

    // Handle status changes.
    if (body.status !== undefined) {
      const newStatus = body.status;

      if (!Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, newStatus)) {
        return NextResponse.json(
          { message: "Invalid event status." },
          { status: 400 }
        );
      }

      if (!ALLOWED_TRANSITIONS[event.status].includes(newStatus)) {
        return NextResponse.json(
          {
            message: `An event with status ${event.status} cannot be changed to ${newStatus}.`,
          },
          { status: 400 }
        );
      }

      const updatedEvent = await prisma.event.update({
        where: { id: event.id },
        data: { status: newStatus },
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
        },
      });

      return NextResponse.json({
        message: `Event status updated to ${newStatus}.`,
        event: updatedEvent,
      });
    }

    // Only draft events can be edited.
    if (event.status !== "DRAFT") {
      return NextResponse.json(
        { message: "Only draft events can be edited." },
        { status: 400 }
      );
    }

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
        { message: "Description cannot exceed 2000 characters." },
        { status: 400 }
      );
    }

    const startDate = new Date(startsAt);
    const endDate = endsAt ? new Date(endsAt) : null;

    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { message: "Please provide a valid start date." },
        { status: 400 }
      );
    }

    if (endDate && Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { message: "Please provide a valid end date." },
        { status: 400 }
      );
    }

    if (endDate && endDate <= startDate) {
      return NextResponse.json(
        { message: "End date must be later than the start date." },
        { status: 400 }
      );
    }

    const updatedEvent = await prisma.event.update({
      where: { id: event.id },
      data: {
        title,
        description: description || null,
        venue,
        startsAt: startDate,
        endsAt: endDate,
      },
      select: {
        id: true,
        title: true,
        description: true,
        venue: true,
        startsAt: true,
        endsAt: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Event management error:", error);

    return NextResponse.json(
      { message: "Unable to update the event." },
      { status: 500 }
    );
  }
}
