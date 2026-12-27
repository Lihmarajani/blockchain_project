
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";


export async function POST(request) {
  try {
    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    // Find the account and its organization.
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        organization: {
          select: {
            status: true,
          },
        },
      },
    });

    // Use the same response for unknown accounts and incorrect passwords.
    if (!user) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordIsValid = await verifyPassword(
      password,
      user.passwordHash
    );

    if (!passwordIsValid) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Check whether the account is active.
    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { message: "Your account is inactive. Please contact the administrator." },
        { status: 403 }
      );
    }

    // Organization administrators and issuing officers
    // must belong to an approved organization.
    if (
      user.role === "ORGANIZATION_ADMIN" ||
      user.role === "ISSUING_OFFICER"
    ) {
      if (
        !user.organization ||
        user.organization.status !== "APPROVED"
      ) {
        return NextResponse.json(
          { message: "Your organization is not approved for access." },
          { status: 403 }
        );
      }
    }

    // Create a secure database-backed session.
    await createSession(user.id);

    return NextResponse.json(
      {
        message: "Login successful.",
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          organizationId: user.organizationId,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { message: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
