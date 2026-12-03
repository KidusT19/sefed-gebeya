import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEthiopianPhone } from "@/lib/auth";
import { formatPrismaListing } from "@/lib/listingFormatter";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.toLowerCase();
    const category = searchParams.get("category");
    const kebele = searchParams.get("kebele");
    const condition = searchParams.get("condition");
    const allowBarter = searchParams.get("barter") === "true";
    const includeSold = searchParams.get("includeSold") !== "false";
    const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null;
    const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null;
    const sort = searchParams.get("sort") || "newest";

    const dbListings = await prisma.listing.findMany({
      include: {
        user: true,
        category: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const allItems = dbListings.map(formatPrismaListing);

    // Apply Filters
    const results = allItems.filter((item) => {
      if (!includeSold && item.status === "SOLD") return false;
      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchWish = item.wishlist.toLowerCase().includes(q);
        const matchSub = item.subcategory.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchWish && !matchSub) return false;
      }
      if (category && item.categorySlug !== category) return false;
      if (kebele && kebele !== "All" && kebele !== "All Ethiopia" && item.kebele !== kebele && item.city !== kebele) {
        return false;
      }
      if (condition && condition !== "All" && item.condition !== condition) return false;
      if (allowBarter && !item.allowBarter) return false;
      if (minPrice !== null && item.price < minPrice) return false;
      if (maxPrice !== null && item.price > maxPrice) return false;
      return true;
    });

    if (sort === "price-low") results.sort((a, b) => a.price - b.price);
    if (sort === "price-high") results.sort((a, b) => b.price - a.price);
    if (sort === "popular") results.sort((a, b) => (b.views || 0) - (a.views || 0));

    return NextResponse.json({
      success: true,
      total: results.length,
      source: "database",
      listings: results,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.title?.trim() || body.price === undefined || !body.kebele?.trim()) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: title, price, and kebele are required." },
        { status: 400 }
      );
    }

    // Resolve authenticated seller user accurately (by sellerId first, then phone/email)
    let user = null;
    if (body.sellerId && !String(body.sellerId).startsWith("guest")) {
      user = await prisma.user.findUnique({ where: { id: String(body.sellerId) } }).catch(() => null);
    }
    if (!user && body.sellerPhone) {
      const normalized = normalizeEthiopianPhone(body.sellerPhone);
      user = await prisma.user.findFirst({ where: { phone: normalized } });
    }
    if (!user && body.sellerEmail) {
      user = await prisma.user.findFirst({ where: { email: String(body.sellerEmail).toLowerCase().trim() } });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authenticated seller account not found. Please sign in again." },
        { status: 401 }
      );
    }

    // Find category (fallback to phones or first available category)
    let category = await prisma.category.findUnique({
      where: { slug: body.category || "phones" },
    });

    if (!category) {
      category = await prisma.category.findFirst();
    }

    if (!category) {
      category = await prisma.category.create({
        data: { name: "Mobile Phones & Tablets", slug: "phones", iconName: "Smartphone" },
      });
    }

    const imagesToStore =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.filter(Boolean)
        : [];

    const created = await prisma.listing.create({
      data: {
        title: body.title.trim(),
        description: body.description?.trim() || "",
        price: Number(body.price) || 0,
        isNegotiable: body.isNegotiable ?? true,
        condition: body.condition || "Like New",
        subcategory: body.subcategory || category.name,
        allowBarter: body.allowBarter ?? true,
        allowCashBuy: true,
        targetWishlist: body.wishlist?.trim() || "",
        city: body.city || user.city || "Addis Ababa",
        kebele: body.kebele.trim(),
        landmark: body.landmark?.trim() || `${body.city || "Adama"} Center`,
        imageUrls: JSON.stringify(imagesToStore),
        views: 1,
        userId: user.id,
        categoryId: category.id,
      },
      include: {
        user: true,
        category: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Listing published successfully to database",
        listing: formatPrismaListing(created),
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Error creating listing:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
