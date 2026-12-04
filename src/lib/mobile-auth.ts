import { jwtVerify } from "jose";
import prisma from "@/lib/prisma";

export const mobileUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  createdAt: true,
  company: {
    select: {
      id: true,
      legalName: true,
    },
  },
} as const;

export function getMobileAuthKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is required for mobile authentication.");
  }

  const key = new TextEncoder().encode(secret);
  if (key.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes for HS256.");
  }

  return key;
}

export async function getUserFromRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!match) return null;

  const key = getMobileAuthKey();
  let userId: string;
  try {
    const { payload } = await jwtVerify(match[1], key, {
      algorithms: ["HS256"],
    });
    if (typeof payload.userId !== "string") return null;
    userId = payload.userId;
  } catch {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: userId },
    select: mobileUserSelect,
  });
}
