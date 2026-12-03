import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId || userId === "guest-user") {
      return NextResponse.json({ success: true, listingIds: [] });
    }

    const favs = await prisma.favorite.findMany({
      where: { userId },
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
    const body = await req.json();
    const { userId, listingId } = body;

    if (!userId || !listingId || userId === "guest-user") {
      return NextResponse.json(
        { success: false, error: "Valid userId and listingId are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ success: true, saved: false });
    } else {
      await prisma.favorite.create({
        data: { userId, listingId },
      });
      return NextResponse.json({ success: true, saved: true });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
