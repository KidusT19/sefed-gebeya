import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/session";

export async function GET() {
  try {
    const { errorResponse } = await requireAdminUser();
    if (errorResponse) return errorResponse;

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        city: true,
        kebele: true,
        landmark: true,
        avatarUrl: true,
        businessName: true,
        verificationStatus: true,
        kycDocType: true,
        kycDocNumber: true,
        kycSubmittedAt: true,
        kycRejectionReason: true,
        isSuspended: true,
        rating: true,
        completedTrades: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      users,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
