import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "sefed_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Deterministic local fallback derived from DATABASE_URL for development only
  const base = process.env.DATABASE_URL || "sefed-market-dev-session-fallback";
  return crypto.createHash("sha256").update(`sefed:${base}`).digest("hex");
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(userId: string, role: string): string {
  const payload = {
    uid: userId,
    role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(
  token?: string | null
): { userId: string; role: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!parsed?.uid || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return { userId: String(parsed.uid), role: String(parsed.role || "BUYER") };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, userId: string, role: string): void {
  const token = createSessionToken(userId, role);
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const verified = verifySessionToken(token);
    if (!verified) return null;

    const user = await prisma.user.findUnique({
      where: { id: verified.userId },
    });
    if (!user || user.isSuspended) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdminUser() {
  const { user, errorResponse } = await requireSessionUser();
  if (errorResponse || !user) {
    return { user: null, errorResponse: errorResponse! };
  }
  if (user.role !== "ADMIN") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Administrator access required." },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}
