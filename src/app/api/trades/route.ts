import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatPrismaListing } from "@/lib/listingFormatter";

async function hydrateTradeOffer(offer: any) {
  let offeredIds: string[] = [];
  try {
    const parsed = JSON.parse(offer.offeredListingIds || "[]");
    if (Array.isArray(parsed)) offeredIds = parsed;
  } catch {}
  if (offer.offeredListingId && !offeredIds.includes(offer.offeredListingId)) {
    offeredIds.unshift(offer.offeredListingId);
  }

  let offeredItems: any[] = [];
  if (offeredIds.length > 0) {
    const found = await prisma.listing.findMany({
      where: { id: { in: offeredIds } },
      include: { user: true, category: true },
    });
    offeredItems = found.map(formatPrismaListing);
  }

  return {
    id: offer.id,
    offerType: offer.offerType,
    status: offer.status,
    cashTopUpAmount: offer.cashTopUpAmount,
    offeredCashAmount: offer.offeredCashAmount,
    meetupLandmark: offer.meetupLandmark || "",
    notes: offer.notes || "",
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
    initiatorId: offer.initiatorId,
    receiverId: offer.receiverId,
    initiator: {
      id: offer.initiator.id,
      name: offer.initiator.name,
      phone: offer.initiator.phone,
      city: offer.initiator.city,
      kebele: offer.initiator.kebele || "",
      avatarUrl: offer.initiator.avatarUrl || "",
    },
    receiver: {
      id: offer.receiver.id,
      name: offer.receiver.name,
      phone: offer.receiver.phone,
      city: offer.receiver.city,
      kebele: offer.receiver.kebele || "",
      avatarUrl: offer.receiver.avatarUrl || "",
    },
    targetListing: formatPrismaListing(offer.targetListing),
    offeredItems,
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId || userId === "guest-user") {
      return NextResponse.json({ success: true, trades: [] });
    }

    const rawTrades = await prisma.tradeOffer.findMany({
      where: {
        OR: [{ initiatorId: userId }, { receiverId: userId }],
      },
      include: {
        initiator: true,
        receiver: true,
        targetListing: { include: { user: true, category: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const trades = await Promise.all(rawTrades.map(hydrateTradeOffer));

    return NextResponse.json({
      success: true,
      total: trades.length,
      trades,
    });
  } catch (err: any) {
    console.error("GET /api/trades error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      offerType = "BARTER",
      targetListingId,
      offeredListingIds = [],
      initiatorId,
      cashTopUpAmount = 0,
      offeredCashAmount = 0,
      meetupLandmark = "",
      notes = "",
    } = body;

    if (!targetListingId || !initiatorId) {
      return NextResponse.json(
        { success: false, error: "targetListingId and initiatorId are required." },
        { status: 400 }
      );
    }

    const targetListing = await prisma.listing.findUnique({
      where: { id: targetListingId },
      include: { user: true, category: true },
    });

    if (!targetListing) {
      return NextResponse.json({ success: false, error: "Target listing not found." }, { status: 404 });
    }

    if (targetListing.userId === initiatorId) {
      return NextResponse.json(
        { success: false, error: "You cannot submit a trade or offer on your own listing." },
        { status: 400 }
      );
    }

    const initiator = await prisma.user.findUnique({ where: { id: initiatorId } });
    if (!initiator) {
      return NextResponse.json(
        { success: false, error: "Authenticated account not found. Please sign in again." },
        { status: 401 }
      );
    }

    const validOfferedIds = Array.isArray(offeredListingIds) ? offeredListingIds.filter(Boolean) : [];
    const primaryOfferedId = validOfferedIds[0] || null;

    const created = await prisma.tradeOffer.create({
      data: {
        offerType: offerType === "CASH_OFFER" ? "CASH_OFFER" : "BARTER",
        targetListingId: targetListing.id,
        offeredListingId: primaryOfferedId,
        offeredListingIds: JSON.stringify(validOfferedIds),
        initiatorId: initiator.id,
        receiverId: targetListing.userId,
        offeredCashAmount: Number(offeredCashAmount) || 0,
        cashTopUpAmount: Number(cashTopUpAmount) || 0,
        meetupLandmark: meetupLandmark || `${targetListing.city} Center`,
        notes: notes?.trim() || "",
        status: "PENDING",
      },
      include: {
        initiator: true,
        receiver: true,
        targetListing: { include: { user: true, category: true } },
      },
    });

    const hydrated = await hydrateTradeOffer(created);

    return NextResponse.json(
      {
        success: true,
        trade: hydrated,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/trades error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
