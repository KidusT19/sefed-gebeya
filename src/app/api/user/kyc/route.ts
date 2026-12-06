import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { sanitizeUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { docType, docNumber, businessName, frontImageUrl, backImageUrl } = body;

    if (!docType || !docNumber?.trim()) {
      return NextResponse.json(
        { success: false, error: "Document type and document number are required." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationStatus: "PENDING",
        kycDocType: String(docType),
        kycDocNumber: String(docNumber).trim(),
        kycFrontUrl: frontImageUrl || null,
        kycBackUrl: backImageUrl || null,
        kycSubmittedAt: new Date(),
        kycRejectionReason: null,
        businessName: businessName ? String(businessName).trim() : user.businessName,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Verification documents submitted for admin review.",
      user: sanitizeUser(updated),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
