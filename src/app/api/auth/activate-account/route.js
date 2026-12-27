
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";

import prisma from "@/lib/prisma";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request) {
  try {
    const body = await request.json();

    const token =
      typeof body.token === "string" ? body.token.trim() : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    const confirmPassword =
      typeof body.confirmPassword === "string"
        ? body.confirmPassword
        : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { message: "Invalid or expired activation link." },
        { status: 400 }
      );
    }

    if (password.length < 10 || password.length > 128) {
      return NextResponse.json(
        { message: "Password must be between 10 and 128 characters." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { message: "Passwords do not match." },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(token);
    const now = new Date();

    const activation = await prisma.accountActivationToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            role: true,
            status: true,
          },
        },
      },
    });

    if (
      !activation ||
      activation.usedAt ||
      activation.expiresAt <= now ||
      activation.user.role !== "CERTIFICATE_HOLDER" ||
      activation.user.status !== "INACTIVE"
    ) {
      return NextResponse.json(
        { message: "Invalid or expired activation link." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const activated = await prisma.$transaction(async (tx) => {
      const tokenUpdate = await tx.accountActivationToken.updateMany({
        where: {
          id: activation.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          usedAt: now,
        },
      });

      if (tokenUpdate.count !== 1) {
        return false;
      }

      const userUpdate = await tx.user.updateMany({
        where: {
          id: activation.user.id,
          role: "CERTIFICATE_HOLDER",
          status: "INACTIVE",
        },
        data: {
          passwordHash,
          status: "ACTIVE",
        },
      });

      if (userUpdate.count !== 1) {
        throw new Error("ACCOUNT_ACTIVATION_FAILED");
      }

      return true;
    });

    if (!activated) {
      return NextResponse.json(
        { message: "This activation link has already been used or has expired." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Your account has been activated successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Account activation error:", error);

    return NextResponse.json(
      { message: "Unable to activate your account. Please try again." },
      { status: 500 }
    );
  }
}
