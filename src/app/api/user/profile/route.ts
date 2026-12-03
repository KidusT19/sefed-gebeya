import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEthiopianPhone, sanitizeUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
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

    if (!id && !phone && !email) {
      return NextResponse.json(
        { success: false, error: "User identifier required (id, phone, or email)." },
        { status: 400 }
      );
    }

    // Find existing user in database
    let existing = null;
    if (id && !id.startsWith("usr-") && !id.startsWith("sel-") && id !== "guest" && id !== "guest-user") {
      try {
        existing = await prisma.user.findUnique({ where: { id } });
      } catch {}
    }

    if (!existing && phone) {
      const cleanPhone = normalizeEthiopianPhone(phone);
      existing = await prisma.user.findFirst({ where: { phone: cleanPhone } });
    }

    if (!existing && email) {
      const cleanEmail = email.toLowerCase().trim();
      existing = await prisma.user.findFirst({ where: { email: cleanEmail } });
    }

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "User account not found in database." },
        { status: 404 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: name !== undefined ? name : existing.name,
        phone: phone ? normalizeEthiopianPhone(phone) : existing.phone,
        email: email !== undefined ? (email ? email.toLowerCase().trim() : null) : existing.email,
        city: city !== undefined ? city : existing.city,
        kebele: kebele !== undefined ? kebele : existing.kebele,
        landmark: landmark !== undefined ? landmark : existing.landmark,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : existing.avatarUrl,
        businessName: businessName !== undefined ? (businessName || null) : existing.businessName,
        bio: bio !== undefined ? (bio || null) : existing.bio,
        preferredLanguage: preferredLanguage !== undefined ? preferredLanguage : existing.preferredLanguage,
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
