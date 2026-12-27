
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export async function POST(request) {
  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request data." },
        { status: 400 }
      );
    }

    const organizationName =
      typeof body.organizationName === "string"
        ? body.organizationName.trim()
        : "";

    const organizationEmail =
      typeof body.organizationEmail === "string"
        ? body.organizationEmail.trim().toLowerCase()
        : "";

    const address =
      typeof body.address === "string"
        ? body.address.trim()
        : "";

    const contactNo =
      typeof body.contactNo === "string"
        ? body.contactNo.trim()
        : "";

    const website =
      typeof body.website === "string"
        ? body.website.trim()
        : "";

    const adminFullName =
      typeof body.adminFullName === "string"
        ? body.adminFullName.trim()
        : "";

    const adminEmail =
      typeof body.adminEmail === "string"
        ? body.adminEmail.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    // Required field validation.
    if (
      !organizationName ||
      !organizationEmail ||
      !adminFullName ||
      !adminEmail ||
      !password
    ) {
      return NextResponse.json(
        {
          message:
            "Organization name, organization email, administrator name, administrator email, and password are required.",
        },
        { status: 400 }
      );
    }

    // Basic email validation.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(organizationEmail) ||
      !emailPattern.test(adminEmail)
    ) {
      return NextResponse.json(
        { message: "Please provide valid email addresses." },
        { status: 400 }
      );
    }

    // Password validation.
    if (password.length < 8) {
      return NextResponse.json(
        {
          message: "Password must contain at least 8 characters.",
        },
        { status: 400 }
      );
    }

    if (password.length > 72) {
      return NextResponse.json(
        {
          message: "Password must not exceed 72 characters.",
        },
        { status: 400 }
      );
    }

    // Input length validation.
    if (
      organizationName.length > 191 ||
      organizationEmail.length > 191 ||
      adminFullName.length > 191 ||
      adminEmail.length > 191 ||
      contactNo.length > 50 ||
      website.length > 2048
    ) {
      return NextResponse.json(
        { message: "One or more fields exceed the allowed length." },
        { status: 400 }
      );
    }

    // Validate website URL if provided.
    if (website) {
      try {
        const parsedWebsite = new URL(website);

        if (
          parsedWebsite.protocol !== "http:" &&
          parsedWebsite.protocol !== "https:"
        ) {
          throw new Error("Invalid protocol");
        }
      } catch {
        return NextResponse.json(
          { message: "Please provide a valid website URL." },
          { status: 400 }
        );
      }
    }

    // Check existing organization email.
    const existingOrganization = await prisma.organization.findUnique({
      where: { email: organizationEmail },
      select: { id: true },
    });

    if (existingOrganization) {
      return NextResponse.json(
        { message: "An organization with this email already exists." },
        { status: 409 }
      );
    }

    // Check existing administrator email.
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "An account with this administrator email already exists." },
        { status: 409 }
      );
    }

    // Hash password before storing it.
    const passwordHash = await bcrypt.hash(password, 12);

    // Create organization and administrator together.
    const organization = await prisma.$transaction(async (transaction) => {
      const newOrganization = await transaction.organization.create({
        data: {
          name: organizationName,
          email: organizationEmail,
          address: address || null,
          contactNo: contactNo || null,
          website: website || null,
          status: "PENDING",
        },
      });

      await transaction.user.create({
        data: {
          fullName: adminFullName,
          email: adminEmail,
          passwordHash,
          role: "ORGANIZATION_ADMIN",
          status: "ACTIVE",
          organizationId: newOrganization.id,
        },
      });

      return newOrganization;
    });

    return NextResponse.json(
      {
        message:
          "Organization registration submitted successfully. Your application is pending administrator approval.",
        organization: {
          id: organization.id,
          name: organization.name,
          email: organization.email,
          status: organization.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Organization registration error:", error);

    if (error?.code === "P2002") {
      return NextResponse.json(
        {
          message:
            "An organization or user with the submitted email already exists.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        message:
          "An unexpected error occurred during registration. Please try again.",
      },
      { status: 500 }
    );
  }
}
