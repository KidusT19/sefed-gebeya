import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, normalizeEthiopianPhone, sanitizeUser } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = normalizeEthiopianPhone(searchParams.get("phone"));
    const email = searchParams.get("email")?.toLowerCase().trim() || "";

    if (phone) {
      const existingByPhone = await prisma.user.findFirst({ where: { phone } });
      if (existingByPhone) {
        return NextResponse.json({
          success: true,
          exists: true,
          field: "phone",
          message: "This phone number is already registered. Please sign in instead.",
        });
      }
    }

    if (email) {
      const existingByEmail = await prisma.user.findFirst({ where: { email } });
      if (existingByEmail) {
        return NextResponse.json({
          success: true,
          exists: true,
          field: "email",
          message: "This email address is already registered. Please sign in instead.",
        });
      }
    }

    return NextResponse.json({ success: true, exists: false });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, phone, password, role, city, kebele, landmark } = body;

    if (!name?.trim()) {
      return NextResponse.json(
        { success: false, error: "Full name or business name is required." },
        { status: 400 }
      );
    }

    if (!password || String(password).length < 4) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 4 characters long." },
        { status: 400 }
      );
    }

    const cleanPhone = normalizeEthiopianPhone(phone);
    const cleanEmail = email && email.trim() ? email.toLowerCase().trim() : null;

    if (!cleanPhone && !cleanEmail) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid phone number or email." },
        { status: 400 }
      );
    }

    if (cleanPhone) {
      const existingPhone = await prisma.user.findFirst({ where: { phone: cleanPhone } });
      if (existingPhone) {
        return NextResponse.json(
          { success: false, error: "An account with this phone number already exists. Please sign in." },
          { status: 409 }
        );
      }
    }

    if (cleanEmail) {
      const existingEmail = await prisma.user.findFirst({ where: { email: cleanEmail } });
      if (existingEmail) {
        return NextResponse.json(
          { success: false, error: "An account with this email address already exists. Please sign in." },
          { status: 409 }
        );
      }
    }

    const passwordHash = hashPassword(String(password));
    const userRole = role === "MERCHANT" ? "MERCHANT" : "BUYER";

    const created = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone || `+2519${Math.floor(10000000 + Math.random() * 90000000)}`,
        passwordHash,
        role: userRole,
        city: city || "Addis Ababa",
        kebele: kebele || city || "Bole",
        landmark: landmark || `${city || "Addis Ababa"} Center`,
        businessName: userRole === "MERCHANT" ? name.trim() : null,
        verificationStatus: "UNVERIFIED",
        rating: 5.0,
        completedTrades: 0,
      },
    });

    const res = NextResponse.json(
      {
        success: true,
        message: "Account created successfully!",
        user: sanitizeUser(created),
      },
      { status: 201 }
    );
    setSessionCookie(res, created.id, created.role);
    return res;
  } catch (err: any) {
    console.error("Signup API error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to create account." },
      { status: 500 }
    );
  }
}
