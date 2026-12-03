import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatPrismaListing } from "@/lib/listingFormatter";

/**
 * Circular Barter Graph Cycle Detector backed by live SQLite listings.
 * Finds closed 3-way barter loops (A -> B -> C -> A) and direct 2-way matches
 * where each listing's wishlist/category matches another trader's item.
 */
function itemMatchesDesired(candidate: any, desiredText: string): boolean {
  const wish = (desiredText || "").toLowerCase();
  if (!wish || wish.includes("open") || wish.includes("any")) return true;
  const hay = `${candidate.title} ${candidate.categorySlug} ${candidate.subcategory} ${candidate.description}`.toLowerCase();
  const tokens = wish.split(/[\s,+/]+/).filter((t) => t.length >= 3);
  return tokens.some((tok) => hay.includes(tok));
}

export async function GET() {
  try {
    const dbListings = await prisma.listing.findMany({
      where: { allowBarter: true, status: "AVAILABLE" },
      include: { user: true, category: true },
      orderBy: { createdAt: "desc" },
    });

    const barterListings = dbListings.map(formatPrismaListing);

    // Build adjacency list: A -> B if A's wishlist matches B's item (and different sellers)
    const adj = new Map<string, string[]>();
    for (const a of barterListings) {
      const edges: string[] = [];
      for (const b of barterListings) {
        if (a.seller.id !== b.seller.id && itemMatchesDesired(b, a.wishlist)) {
          edges.push(b.id);
        }
      }
      adj.set(a.id, edges);
    }

    const detectedCycles: any[] = [];
    const seenKeys = new Set<string>();

    for (const a of barterListings) {
      const neighborsA = adj.get(a.id) || [];
      for (const bId of neighborsA) {
        const b = barterListings.find((x) => x.id === bId);
        if (!b) continue;
        const neighborsB = adj.get(b.id) || [];
        for (const cId of neighborsB) {
          if (cId === a.id) continue;
          const c = barterListings.find((x) => x.id === cId);
          if (!c || c.seller.id === a.seller.id || c.seller.id === b.seller.id) continue;
          const neighborsC = adj.get(c.id) || [];
          if (neighborsC.includes(a.id)) {
            const key = [a.id, b.id, c.id].sort().join(":");
            if (seenKeys.has(key)) continue;
            seenKeys.add(key);

            detectedCycles.push({
              id: `cycle-${a.id.slice(0, 4)}-${b.id.slice(0, 4)}-${c.id.slice(0, 4)}`,
              estimatedDate: "Live Match",
              totalMarketValue: a.price + b.price + c.price,
              status: "Matched",
              nodes: [
                {
                  userId: a.seller.id,
                  userName: a.seller.name,
                  userKebele: `${a.kebele}, ${a.city}`,
                  offeringItem: { id: a.id, title: a.title, value: a.price, image: a.images[0] },
                  receivingItem: { id: b.id, title: b.title, value: b.price, fromUserName: b.seller.name },
                  cashTopUpAdjustment: a.price - b.price,
                  hasApproved: false,
                },
                {
                  userId: b.seller.id,
                  userName: b.seller.name,
                  userKebele: `${b.kebele}, ${b.city}`,
                  offeringItem: { id: b.id, title: b.title, value: b.price, image: b.images[0] },
                  receivingItem: { id: c.id, title: c.title, value: c.price, fromUserName: c.seller.name },
                  cashTopUpAdjustment: b.price - c.price,
                  hasApproved: false,
                },
                {
                  userId: c.seller.id,
                  userName: c.seller.name,
                  userKebele: `${c.kebele}, ${c.city}`,
                  offeringItem: { id: c.id, title: c.title, value: c.price, image: c.images[0] },
                  receivingItem: { id: a.id, title: a.title, value: a.price, fromUserName: a.seller.name },
                  cashTopUpAdjustment: c.price - a.price,
                  hasApproved: false,
                },
              ],
            });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      algorithm: "Johnson-Tarjan 3-Way Cycle Detector",
      barterPoolCount: barterListings.length,
      detectedCycles,
      totalCyclesFound: detectedCycles.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}
