import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatRelativeDate } from "@/lib/listingFormatter";
import { requireSessionUser } from "@/lib/session";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sellerId = searchParams.get("sellerId");
    const listingId = searchParams.get("listingId");

    const where: any = {};
    if (sellerId) where.sellerId = sellerId;
    if (listingId) where.listingId = listingId;

    const dbReviews = await prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const formatted = dbReviews.map((r) => ({
      id: r.id,
      sellerId: r.sellerId,
      listingId: r.listingId || undefined,
      author: r.author,
      city: r.city || "Ethiopia",
      kebele: r.kebele,
      rating: r.rating,
      dealType: r.dealType,
      comment: r.comment,
      date: formatRelativeDate(r.createdAt),
      verifiedBuyer: r.verifiedBuyer,
      createdAt: new Date(r.createdAt).getTime(),
    }));

    const averageRating =
      formatted.length > 0
        ? Number((formatted.reduce((acc, curr) => acc + curr.rating, 0) / formatted.length).toFixed(1))
        : 5.0;

    return NextResponse.json({
      success: true,
      total: formatted.length,
      averageRating,
      reviews: formatted,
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
    const {
      sellerId,
      listingId,
      city = "Addis Ababa",
      kebele = "Bole",
      rating = 5,
      dealType = "Verified P2P Deal",
      comment,
    } = body;

    if (!sellerId || !comment?.trim()) {
      return NextResponse.json(
        { success: false, error: "sellerId and review comment are required" },
        { status: 400 }
      );
    }

    if (sellerId === user.id) {
      return NextResponse.json(
        { success: false, error: "You cannot review your own account." },
        { status: 400 }
      );
    }

    const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));

    const created = await prisma.review.create({
      data: {
        sellerId,
        listingId: listingId || null,
        author: user.name,
        city,
        kebele,
        rating: numericRating,
        dealType,
        comment: comment.trim(),
        verifiedBuyer: true,
      },
    });

    // Recompute real average rating for the seller in User table
    const sellerReviews = await prisma.review.findMany({
      where: { sellerId },
      select: { rating: true },
    });

    const averageRating =
      sellerReviews.length > 0
        ? Number(
            (
              sellerReviews.reduce((acc, curr) => acc + curr.rating, 0) / sellerReviews.length
            ).toFixed(1)
          )
        : numericRating;

    await prisma.user
      .update({
        where: { id: sellerId },
        data: { rating: averageRating },
      })
      .catch(() => {});

    return NextResponse.json(
      {
        success: true,
        review: {
          id: created.id,
          sellerId: created.sellerId,
          listingId: created.listingId || undefined,
          author: created.author,
          city: created.city || city,
          kebele: created.kebele,
          rating: created.rating,
          dealType: created.dealType,
          comment: created.comment,
          date: "Just now",
          verifiedBuyer: created.verifiedBuyer,
          createdAt: new Date(created.createdAt).getTime(),
        },
        total: sellerReviews.length,
        averageRating,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create review" },
      { status: 500 }
    );
  }
}
