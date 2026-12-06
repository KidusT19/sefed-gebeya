import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/session";

export async function PATCH(req: Request) {
  try {
    const { user: adminUser, errorResponse } = await requireAdminUser();
    if (errorResponse || !adminUser) return errorResponse!;

    const body = await req.json();
    const { targetUserId, verificationStatus, kycRejectionReason, isSuspended } = body;

    if (!targetUserId) {
      return NextResponse.json(
        { success: false, error: "targetUserId is required." },
        { status: 400 }
      );
    }

    if (targetUserId === adminUser.id && isSuspended === true) {
      return NextResponse.json(
        { success: false, error: "You cannot suspend your own administrator account." },
        { status: 400 }
      );
    }

    const data: any = {};
    if (
      verificationStatus &&
      ["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"].includes(verificationStatus)
    ) {
      data.verificationStatus = verificationStatus;
      data.kycRejectionReason =
        verificationStatus === "REJECTED" ? kycRejectionReason || "Document could not be verified" : null;
    }
    if (typeof isSuspended === "boolean") {
      data.isSuspended = isSuspended;
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data,
      select: {
        id: true,
        name: true,
        verificationStatus: true,
        kycRejectionReason: true,
        isSuspended: true,
      },
    });

    return NextResponse.json({
      success: true,
      user: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
