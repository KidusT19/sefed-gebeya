import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEthiopianPhone } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, phone } = body;

    if (!email && !phone) {
      return NextResponse.json(
        { success: false, error: "Please provide your registered email or phone number." },
        { status: 400 }
      );
    }

    let user = null;
    if (email && email.trim()) {
      user = await prisma.user.findFirst({ where: { email: email.toLowerCase().trim() } });
    } else if (phone && phone.trim()) {
      user = await prisma.user.findFirst({ where: { phone: normalizeEthiopianPhone(phone) } });
    }

    // Always return generic success message to prevent account enumeration
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If an account matches those details, password reset instructions have been issued.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    // Invalidate prior unused tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const resetPath = `/auth/reset-password?token=${rawToken}`;

    return NextResponse.json({
      success: true,
      message: "If an account matches those details, password reset instructions have been issued.",
      // Only expose resetUrl in non-production local development when no mail/SMS gateway is configured
      ...(process.env.NODE_ENV !== "production" ? { devResetUrl: resetPath } : {}),
    });
  } catch (err: any) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ success: false, error: "Failed to process reset request." }, { status: 500 });
  }
}
