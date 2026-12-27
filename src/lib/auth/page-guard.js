
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";

/**
 * Protects server-rendered pages using authentication
 * and role-based authorization.
 *
 * Example:
 * await requirePageRole(["PLATFORM_ADMIN"]);
 */
export async function requirePageRole(allowedRoles = []) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  const result = await requireRole(token, allowedRoles);

  if (!result.authorized) {
    if (result.status === 401) {
      redirect("/login");
    }

    redirect("/unauthorized");
  }

  return result.user;
}
