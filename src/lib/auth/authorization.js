
import "server-only";

import { getCurrentUser } from "@/lib/auth/session";

/**
 * Available system roles.
 */
export const USER_ROLES = {
  PLATFORM_ADMIN: "PLATFORM_ADMIN",
  ORGANIZATION_ADMIN: "ORGANIZATION_ADMIN",
  ISSUING_OFFICER: "ISSUING_OFFICER",
  CERTIFICATE_HOLDER: "CERTIFICATE_HOLDER",
};

/**
 * Checks whether the user has an active account
 * and an approved organization when required.
 */
async function validateUser(user) {
  if (!user || user.status !== "ACTIVE") {
    return false;
  }

  if (
    user.role === USER_ROLES.ORGANIZATION_ADMIN ||
    user.role === USER_ROLES.ISSUING_OFFICER
  ) {
    if (!user.organizationId) {
      return false;
    }

    const prisma = (await import("@/lib/prisma")).default;

    const organization = await prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: { status: true },
    });

    if (!organization || organization.status !== "APPROVED") {
      return false;
    }
  }

  return true;
}

/**
 * Retrieves and validates the current authenticated user.
 */
export async function requireUser(token) {
  const user = await getCurrentUser(token);

  if (!user) {
    return {
      authorized: false,
      status: 401,
      message: "Authentication required.",
      user: null,
    };
  }

  const isValid = await validateUser(user);

  if (!isValid) {
    return {
      authorized: false,
      status: 403,
      message: "Your account or organization is not authorized.",
      user: null,
    };
  }

  return {
    authorized: true,
    status: 200,
    message: "Authenticated successfully.",
    user,
  };
}

/**
 * Checks whether the authenticated user has one of
 * the permitted roles.
 *
 * Example:
 * requireRole(token, [USER_ROLES.PLATFORM_ADMIN])
 */
export async function requireRole(token, allowedRoles = []) {
  const authentication = await requireUser(token);

  if (!authentication.authorized) {
    return authentication;
  }

  if (
    !Array.isArray(allowedRoles) ||
    allowedRoles.length === 0
  ) {
    return {
      authorized: false,
      status: 403,
      message: "No authorized roles were specified.",
      user: null,
    };
  }

  if (!allowedRoles.includes(authentication.user.role)) {
    return {
      authorized: false,
      status: 403,
      message: "You do not have permission to perform this action.",
      user: null,
    };
  }

  return authentication;
}

/**
 * Checks whether a user belongs to a particular organization.
 * Platform Administrators can access organization-level
 * resources across the platform.
 */
export function requireOrganizationAccess(user, organizationId) {
  if (!user || user.status !== "ACTIVE") {
    return false;
  }

  if (user.role === USER_ROLES.PLATFORM_ADMIN) {
    return true;
  }

  if (
    user.role !== USER_ROLES.ORGANIZATION_ADMIN &&
    user.role !== USER_ROLES.ISSUING_OFFICER
  ) {
    return false;
  }

  return (
    Boolean(user.organizationId) &&
    user.organizationId === organizationId
  );
}
