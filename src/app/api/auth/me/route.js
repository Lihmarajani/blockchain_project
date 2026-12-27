
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET(request) {
  // Keep this outside try/catch so Next.js can handle
  // its prerendering control signal.
  const token = request.cookies.get("cert_session")?.value;

  try {
    const user = await getCurrentUser(token);

    if (!user) {
      return NextResponse.json(
        { authenticated: false, message: "Not authenticated." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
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
    console.error("Current user error:", error);

    return NextResponse.json(
      { message: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
