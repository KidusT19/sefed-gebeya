import { ProductListing } from "@/types/marketplace";

const VALID_CONDITIONS = ["Brand New", "Like New", "Excellent", "Good", "Fair"] as const;
type ConditionType = (typeof VALID_CONDITIONS)[number];

export function normalizeCondition(cond?: string | null): ConditionType {
  if (cond && VALID_CONDITIONS.includes(cond as ConditionType)) {
    return cond as ConditionType;
  }
  return "Like New";
}

export function formatRelativeDate(dateInput?: Date | string | null): string {
  if (!dateInput) return "Recently";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatPrismaListing(item: any): ProductListing {
  let parsedImages: string[] = [];
  try {
    const parsed = JSON.parse(item.imageUrls);
    if (Array.isArray(parsed)) parsedImages = parsed.filter(Boolean);
  } catch {
    if (item.imageUrls) parsedImages = [item.imageUrls];
  }

  return {
    id: item.id,
    title: item.title,
    price: item.price,
    isNegotiable: item.isNegotiable ?? true,
    condition: normalizeCondition(item.condition),
    categorySlug: item.category?.slug || "phones",
    subcategory: item.subcategory || item.category?.name || "General",
    description: item.description,
    images:
      parsedImages.length > 0
        ? parsedImages
        : ["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80"],
    city: item.city,
    kebele: item.kebele,
    landmark: item.landmark || `${item.city || "Adama"} Center`,
    allowBarter: item.allowBarter,
    wishlist: item.targetWishlist || "",
    allowCash: item.allowCashBuy ?? true,
    seller: {
      id: item.user.id,
      name: item.user.name,
      phone: item.user.phone,
      email: item.user.email || undefined,
      whatsapp: item.user.phone,
      city: item.user.city,
      kebele: item.user.kebele || item.kebele,
      isVerified: item.user.verificationStatus === "VERIFIED",
      verificationStatus: item.user.verificationStatus || "UNVERIFIED",
      businessName: item.user.businessName || undefined,
      memberSince: item.user.createdAt
        ? new Date(item.user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })
        : "2026",
      rating: item.user.rating ?? 5.0,
      completedDeals: item.user.completedTrades ?? 0,
      avatar: item.user.avatarUrl?.includes("images.unsplash.com") ? "" : item.user.avatarUrl || "",
    },
    postedDate: formatRelativeDate(item.createdAt),
    views: item.views ?? 0,
    isFeatured: false,
    status: item.status === "SOLD" ? "SOLD" : "ACTIVE",
  };
}
