
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth/authorization";

export async function PATCH(request, { params }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("cert_session")?.value;

    const authentication = await requireRole(token, [
      "ORGANIZATION_ADMIN",
      "ISSUING_OFFICER",
    ]);

    if (!authentication.authorized) {
      return NextResponse.json(
        { message: authentication.message },
        { status: authentication.status }
      );
    }

    const user = authentication.user;
    const { id } = await params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { message: "Invalid request ID." },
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

    const { decision, remarks } = body;

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return NextResponse.json(
        { message: "Decision must be APPROVED or REJECTED." },
        { status: 400 }
      );
    }

    if (
      remarks !== undefined &&
      remarks !== null &&
      (typeof remarks !== "string" || remarks.length > 2000)
    ) {
      return NextResponse.json(
        { message: "Remarks must be text and cannot exceed 2,000 characters." },
        { status: 400 }
      );
    }

    const cleanRemarks =
      typeof remarks === "string" ? remarks.trim() : null;

    const result = await prisma.$transaction(async (tx) => {
      const existingRequest = await tx.goodMoralRequest.findUnique({
        where: { id },
        select: {
          id: true,
          requestNumber: true,
          status: true,
          organizationId: true,
        },
      });

      if (!existingRequest) {
        return {
          error: "Request not found.",
          status: 404,
        };
      }

      if (existingRequest.organizationId !== user.organizationId) {
        return {
          error: "You are not authorized to review this request.",
          status: 403,
        };
      }

      if (existingRequest.status !== "PENDING") {
        return {
          error: "This request has already been reviewed.",
          status: 409,
        };
      }

      const updateResult = await tx.goodMoralRequest.updateMany({
        where: {
          id,
          organizationId: user.organizationId,
          status: "PENDING",
        },
        data: {
          status: decision,
          reviewedById: user.id,
          reviewedAt: new Date(),
          remarks: cleanRemarks || null,
        },
      });

      if (updateResult.count !== 1) {
        return {
          error: "The request was already processed. Refresh and try again.",
          status: 409,
        };
      }

      return {
        success: true,
        requestNumber: existingRequest.requestNumber,
        decision,
      };
    });

    if (result.error) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        message: `Request ${result.decision.toLowerCase()} successfully.`,
        requestNumber: result.requestNumber,
        status: result.decision,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Good Moral request review error:", error);

    return NextResponse.json(
      { message: "An unexpected error occurred while reviewing the request." },
      { status: 500 }
    );
  }
}
