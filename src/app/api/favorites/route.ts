import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";

export async function GET() {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const favs = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { listingId: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      listingIds: favs.map((f) => f.listingId),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { listingId } = body;

    if (!listingId) {
      return NextResponse.json(
        { success: false, error: "listingId is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_listingId: { userId: user.id, listingId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ success: true, saved: false });
    } else {
      await prisma.favorite.create({
        data: { userId: user.id, listingId },
      });
      return NextResponse.json({ success: true, saved: true });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
