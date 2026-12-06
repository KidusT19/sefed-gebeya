import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";

export async function GET(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const listingId = searchParams.get("listingId");

    const where: any = {
      offerType: "CASH_OFFER",
      OR: [{ initiatorId: user.id }, { receiverId: user.id }],
    };
    if (listingId) where.targetListingId = listingId;

    const dbOffers = await prisma.tradeOffer.findMany({
      where,
      include: {
        targetListing: true,
        initiator: true,
        receiver: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const offers = dbOffers.map((o) => ({
      id: o.id,
      listingId: o.targetListingId,
      listingTitle: o.targetListing.title,
      listingPrice: o.targetListing.price,
      offeredPrice: o.offeredCashAmount,
      sellerId: o.receiverId,
      sellerName: o.receiver.name,
      sellerPhone: o.receiver.phone,
      buyerId: o.initiatorId,
      buyerName: o.initiator.name,
      message: o.notes || "",
      status: o.status,
      date: new Date(o.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      createdAt: new Date(o.createdAt).getTime(),
    }));

    return NextResponse.json({
      success: true,
      total: offers.length,
      offers,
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
    const { listingId, offeredPrice, message } = body;

    if (!listingId || !offeredPrice) {
      return NextResponse.json(
        { success: false, error: "listingId and offeredPrice are required" },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { user: true },
    });

    if (!listing) {
      return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
    }

    if (listing.userId === user.id) {
      return NextResponse.json(
        { success: false, error: "You cannot submit an offer on your own listing." },
        { status: 400 }
      );
    }

    const created = await prisma.tradeOffer.create({
      data: {
        offerType: "CASH_OFFER",
        targetListingId: listing.id,
        initiatorId: user.id,
        receiverId: listing.userId,
        offeredCashAmount: Number(offeredPrice),
        cashTopUpAmount: 0,
        notes: message || "Cash offer submitted via Sefed Market",
        status: "PENDING",
      },
      include: {
        targetListing: true,
        initiator: true,
        receiver: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        offer: {
          id: created.id,
          listingId: created.targetListingId,
          listingTitle: created.targetListing.title,
          listingPrice: created.targetListing.price,
          offeredPrice: created.offeredCashAmount,
          sellerId: created.receiverId,
          sellerName: created.receiver.name,
          sellerPhone: created.receiver.phone,
          buyerId: created.initiatorId,
          buyerName: created.initiator.name,
          message: created.notes || "",
          status: created.status,
          date: "Just now",
          createdAt: new Date(created.createdAt).getTime(),
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create offer" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { offerId, status } = body;

    if (!offerId || !status) {
      return NextResponse.json(
        { success: false, error: "offerId and status are required" },
        { status: 400 }
      );
    }

    const existing = await prisma.tradeOffer.findUnique({ where: { id: offerId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Offer not found" }, { status: 404 });
    }
    if (existing.receiverId !== user.id && existing.initiatorId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Not authorized to update this offer." }, { status: 403 });
    }

    const updated = await prisma.tradeOffer.update({
      where: { id: offerId },
      data: { status },
    });

    return NextResponse.json({
      success: true,
      offer: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update offer" },
      { status: 500 }
    );
  }
}
