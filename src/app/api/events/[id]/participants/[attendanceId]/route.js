
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireRole, USER_ROLES } from "@/lib/auth/authorization";

export async function PATCH(request, { params }) {
  const token = request.cookies.get("cert_session")?.value;

  try {
    // Only Organization Administrators can confirm attendance.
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
    const { id: eventId, attendanceId } = await params;

    if (!user.organizationId) {
      return NextResponse.json(
        { message: "Your account is not connected to an organization." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const status =
      typeof body.status === "string" ? body.status.toUpperCase() : "";

    // Only PRESENT and ABSENT are valid confirmation statuses.
    if (!["PRESENT", "ABSENT"].includes(status)) {
      return NextResponse.json(
        { message: "Attendance status must be PRESENT or ABSENT." },
        { status: 400 }
      );
    }

    // Verify that the event belongs to the administrator's organization.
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

    if (!["PUBLISHED", "COMPLETED"].includes(event.status)) {
      return NextResponse.json(
        {
          message:
            "Attendance can only be confirmed for published or completed events.",
        },
        { status: 400 }
      );
    }

    // Verify that the participant belongs to this event.
    const attendance = await prisma.eventAttendance.findFirst({
      where: {
        id: attendanceId,
        eventId: event.id,
      },
      select: {
        id: true,
        status: true,
        certificate: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!attendance) {
      return NextResponse.json(
        { message: "Participant registration not found." },
        { status: 404 }
      );
    }

    // Do not change attendance after a certificate has been issued.
    if (attendance.certificate) {
      return NextResponse.json(
        {
          message:
            "Attendance cannot be changed because a certificate has already been issued.",
        },
        { status: 409 }
      );
    }

    const confirmedAt = new Date();

    // Update attendance and confirmation details.
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.eventAttendance.updateMany({
        where: {
          id: attendanceId,
          eventId: event.id,
          status: {
            in: ["REGISTERED", "PRESENT", "ABSENT"],
          },
          certificate: {
            is: null,
          },
        },
        data: {
          status,
          confirmedById: user.id,
          confirmedAt,
        },
      });

      if (updated.count !== 1) {
        throw new Error("ATTENDANCE_UPDATE_CONFLICT");
      }

      return tx.eventAttendance.findUnique({
        where: {
          id: attendanceId,
        },
        select: {
          id: true,
          status: true,
          confirmedAt: true,
          holder: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          confirmedBy: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      });
    });

    return NextResponse.json({
      message: `Attendance successfully marked as ${status}.`,
      attendance: result,
    });
  } catch (error) {
    if (error?.message === "ATTENDANCE_UPDATE_CONFLICT") {
      return NextResponse.json(
        {
          message:
            "Attendance could not be updated. The record may have changed or a certificate may already have been issued.",
        },
        { status: 409 }
      );
    }

    console.error("Attendance confirmation error:", error);

    return NextResponse.json(
      { message: "Unable to update attendance." },
      { status: 500 }
    );
  }
}
