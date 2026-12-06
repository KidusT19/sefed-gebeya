import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEthiopianPhone, sanitizeUser } from "@/lib/auth";
import { requireSessionUser } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const {
      name,
      phone,
      email,
      city,
      kebele,
      landmark,
      avatarUrl,
      businessName,
      bio,
      preferredLanguage,
    } = body;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: name !== undefined ? String(name).trim() : user.name,
        phone: phone ? normalizeEthiopianPhone(phone) : user.phone,
        email: email !== undefined ? (email ? String(email).toLowerCase().trim() : null) : user.email,
        city: city !== undefined ? city : user.city,
        kebele: kebele !== undefined ? kebele : user.kebele,
        landmark: landmark !== undefined ? landmark : user.landmark,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl,
        businessName: businessName !== undefined ? (businessName || null) : user.businessName,
        bio: bio !== undefined ? (bio || null) : user.bio,
        preferredLanguage: preferredLanguage !== undefined ? preferredLanguage : user.preferredLanguage,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully in database",
      user: sanitizeUser(updated),
    });
  } catch (err: any) {
    console.error("Profile update error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
