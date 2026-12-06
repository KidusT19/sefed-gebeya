import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/session";

export async function GET() {
  try {
    const { errorResponse } = await requireAdminUser();
    if (errorResponse) return errorResponse;
    const [usersCount, listingsCount, activeListingsCount, tradesCount, messagesCount, reviewsCount, recentTrades] =
      await Promise.all([
        prisma.user.count(),
        prisma.listing.count(),
        prisma.listing.count({ where: { status: "AVAILABLE" } }),
        prisma.tradeOffer.count(),
        prisma.chatMessage.count(),
        prisma.review.count(),
        prisma.tradeOffer.findMany({
          take: 10,
          orderBy: { createdAt: "desc" },
          include: {
            initiator: { select: { name: true, city: true } },
            receiver: { select: { name: true, city: true } },
            targetListing: { select: { title: true, price: true } },
          },
        }),
      ]);

    return NextResponse.json({
      success: true,
      stats: {
        usersCount,
        listingsCount,
        activeListingsCount,
        tradesCount,
        messagesCount,
        reviewsCount,
      },
      recentTrades: recentTrades.map((t) => ({
        id: t.id,
        offerType: t.offerType,
        status: t.status,
        itemTitle: t.targetListing.title,
        itemPrice: t.targetListing.price,
        cashTopUpAmount: t.cashTopUpAmount,
        offeredCashAmount: t.offeredCashAmount,
        initiatorName: t.initiator.name,
        receiverName: t.receiver.name,
        meetupLandmark: t.meetupLandmark || "Public Landmark",
        createdAt: t.createdAt,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
