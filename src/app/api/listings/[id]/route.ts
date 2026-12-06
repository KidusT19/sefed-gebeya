import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatPrismaListing } from "@/lib/listingFormatter";
import { requireSessionUser } from "@/lib/session";

export async function GET(
  req: Request,
  context: { params: { id: string } }
) {
  try {
    const id = context.params.id;
    const { searchParams } = new URL(req.url);
    const trackView = searchParams.get("trackView") === "true";

    const existing = await prisma.listing.findUnique({
      where: { id },
      include: { user: true, category: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
    }

    const record = trackView
      ? await prisma.listing.update({
          where: { id },
          data: { views: { increment: 1 } },
          include: { user: true, category: true },
        })
      : existing;

    return NextResponse.json({
      success: true,
      listing: formatPrismaListing(record),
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

    const id = context.params.id;
    const body = await req.json();

    const existing = await prisma.listing.findUnique({
      where: { id },
      include: { user: true, category: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
    }

    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "You are not authorized to edit this listing." },
        { status: 403 }
      );
    }

    let nextCategoryId = existing.categoryId;
    if (body.category) {
      const foundCat = await prisma.category.findUnique({ where: { slug: body.category } });
      if (foundCat) nextCategoryId = foundCat.id;
    }

    const nextStatus =
      body.status === "SOLD"
        ? "SOLD"
        : body.status === "ACTIVE" || body.status === "AVAILABLE"
        ? "AVAILABLE"
        : existing.status;

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title.trim() : existing.title,
        description: body.description !== undefined ? body.description.trim() : existing.description,
        price: body.price !== undefined ? Number(body.price) : existing.price,
        isNegotiable: body.isNegotiable !== undefined ? Boolean(body.isNegotiable) : existing.isNegotiable,
        condition: body.condition !== undefined ? body.condition : existing.condition,
        subcategory: body.subcategory !== undefined ? body.subcategory : existing.subcategory,
        allowBarter: body.allowBarter !== undefined ? Boolean(body.allowBarter) : existing.allowBarter,
        targetWishlist: body.wishlist !== undefined ? body.wishlist.trim() : existing.targetWishlist,
        city: body.city !== undefined ? body.city : existing.city,
        kebele: body.kebele !== undefined ? body.kebele.trim() : existing.kebele,
        landmark: body.landmark !== undefined ? body.landmark.trim() : existing.landmark,
        imageUrls:
          Array.isArray(body.images) && body.images.length > 0
            ? JSON.stringify(body.images)
            : existing.imageUrls,
        status: nextStatus,
        categoryId: nextCategoryId,
      },
      include: { user: true, category: true },
    });

    return NextResponse.json({
      success: true,
      listing: formatPrismaListing(updated),
    });
  } catch (err: any) {
    console.error("Update listing error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const id = context.params.id;

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
    }

    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "You are not authorized to delete this listing." },
        { status: 403 }
      );
    }

    await prisma.listing.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Listing permanently deleted from database.",
    });
  } catch (err: any) {
    console.error("Delete listing error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
