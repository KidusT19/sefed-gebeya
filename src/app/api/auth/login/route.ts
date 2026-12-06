import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  isLegacyPlaceholderHash,
  normalizeEthiopianPhone,
  sanitizeUser,
  verifyPassword,
} from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, email, password } = body;

    if (!phone && !email) {
      return NextResponse.json(
        { success: false, error: "Please provide either an email or mobile number." },
        { status: 400 }
      );
    }

    if (!password || String(password).length < 4) {
      return NextResponse.json(
        { success: false, error: "Please enter your password (minimum 4 characters)." },
        { status: 400 }
      );
    }

    let user = null;

    if (email && email.trim()) {
      const cleanEmail = email.toLowerCase().trim();
      user = await prisma.user.findFirst({
        where: { email: cleanEmail },
      });
    } else if (phone && phone.trim()) {
      const cleanPhone = normalizeEthiopianPhone(phone);
      user = await prisma.user.findFirst({
        where: { phone: cleanPhone },
      });
    }

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "No account found with those details. Please check your phone/email or create a free account.",
        },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        {
          success: false,
          error: "This account has been suspended by moderation. Contact support for assistance.",
        },
        { status: 403 }
      );
    }

    // Verify salted scrypt password (seamlessly upgrading legacy seed placeholder hashes once)
    if (isLegacyPlaceholderHash(user.passwordHash)) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(String(password)) },
      });
    } else {
      const valid = verifyPassword(String(password), user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { success: false, error: "Incorrect password. Please check your password and try again." },
          { status: 401 }
        );
      }
    }

    const res = NextResponse.json({
      success: true,
      message: `Signed in successfully as ${user.name}`,
      user: sanitizeUser(user),
    });
    setSessionCookie(res, user.id, user.role);
    return res;
  } catch (err: any) {
    console.error("Login API error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
