import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatPrismaListing } from "@/lib/listingFormatter";
import { requireSessionUser } from "@/lib/session";

async function hydrateOne(offer: any) {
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

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const offer = await prisma.tradeOffer.findUnique({
      where: { id: context.params.id },
      include: {
        initiator: true,
        receiver: true,
        targetListing: { include: { user: true, category: true } },
      },
    });

    if (!offer) {
      return NextResponse.json({ success: false, error: "Trade offer not found" }, { status: 404 });
    }

    if (offer.initiatorId !== user.id && offer.receiverId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Not authorized to view this deal room." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      trade: await hydrateOne(offer),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { status, cashTopUpAmount, offeredCashAmount, notes } = body;

    const existing = await prisma.tradeOffer.findUnique({
      where: { id: context.params.id },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Trade offer not found" }, { status: 404 });
    }

    const isInitiator = existing.initiatorId === user.id;
    const isReceiver = existing.receiverId === user.id;
    if (!isInitiator && !isReceiver && user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Not authorized for this trade." }, { status: 403 });
    }

    if (status === "DECLINED" || status === "COUNTERED") {
      if (!isReceiver && user.role !== "ADMIN") {
        return NextResponse.json(
          { success: false, error: "Only the seller can decline or counter this proposal." },
          { status: 403 }
        );
      }
    } else if (status === "CANCELLED") {
      if (!isInitiator && user.role !== "ADMIN") {
        return NextResponse.json(
          { success: false, error: "Only the proposer can cancel this proposal." },
          { status: 403 }
        );
      }
    } else if (status === "ACCEPTED") {
      if (existing.status === "COUNTERED" && !isInitiator && !isReceiver) {
        return NextResponse.json({ success: false, error: "Not authorized." }, { status: 403 });
      }
      if (existing.status === "PENDING" && !isReceiver && user.role !== "ADMIN") {
        return NextResponse.json(
          { success: false, error: "Only the seller can accept a pending proposal." },
          { status: 403 }
        );
      }
    }

    const updated = await prisma.tradeOffer.update({
      where: { id: existing.id },
      data: {
        status: status || existing.status,
        cashTopUpAmount:
          cashTopUpAmount !== undefined ? Number(cashTopUpAmount) : existing.cashTopUpAmount,
        offeredCashAmount:
          offeredCashAmount !== undefined ? Number(offeredCashAmount) : existing.offeredCashAmount,
        notes: notes !== undefined ? notes : existing.notes,
      },
      include: {
        initiator: true,
        receiver: true,
        targetListing: { include: { user: true, category: true } },
      },
    });

    // If deal marked COMPLETED, increment completedTrades on both users
    if (status === "COMPLETED" && existing.status !== "COMPLETED") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: existing.initiatorId },
          data: { completedTrades: { increment: 1 } },
        }),
        prisma.user.update({
          where: { id: existing.receiverId },
          data: { completedTrades: { increment: 1 } },
        }),
      ]);
    }

    return NextResponse.json({
      success: true,
      trade: await hydrateOne(updated),
    });
  } catch (err: any) {
    console.error("PATCH /api/trades/[id] error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
