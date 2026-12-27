
import "server-only";
import bcrypt from "bcryptjs";

export async function verifyPassword(password, passwordHash) {
  if (
    typeof password !== "string" ||
    typeof passwordHash !== "string" ||
    !password ||
    !passwordHash
  ) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}
