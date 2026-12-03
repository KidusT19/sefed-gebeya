"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMarketplace } from "@/context/MarketplaceContext";
import { CircularTradeCycle } from "@/types/marketplace";
import {
  Repeat,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  RefreshCw,
  MapPin,
  MessageSquare,
} from "lucide-react";

export default function CircularSwapsPage() {
  const { currentUser, listings } = useMarketplace();
  const [cycles, setCycles] = useState<CircularTradeCycle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});

  const loadMatches = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/swaps/match");
      const data = await res.json();
      if (data.success && Array.isArray(data.detectedCycles)) {
        setCycles(data.detectedCycles);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const barterListings = listings.filter((l) => l.allowBarter && l.status !== "SOLD");
  const cycle = cycles[0] || null;

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto px-4 pt-4">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-slate-900 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            <Repeat className="w-3.5 h-3.5 text-blue-600" />
            Live Barter &amp; Multi-Party Swap Matching &bull; መላው ኢትዮጵያ
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Device Swaps &amp; 3-Way Trade Matching
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm max-w-2xl leading-relaxed font-medium">
            Discover direct swaps or automated 3-way circular loops from live marketplace listings across Ethiopia.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMatches}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer shrink-0 self-start sm:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Scan Live Listings</span>
        </button>
      </div>

      {/* Live 3-Way Loop Match or Informative Empty State */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-blue-600 animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-600">Scanning live barter listings for 3-way swap cycles...</p>
        </div>
      ) : !cycle ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center border border-amber-200">
            <Repeat className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-slate-900">No 3-Way Circular Loops Matched Yet</h2>
            <p className="text-xs text-slate-500 leading-relaxed max-w-lg mx-auto">
              3-way loops automatically form when 3 distinct traders each list an item and specify what they want in return. You can still propose a direct 2-way or multi-item barter deal on any swap-enabled listing below!
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/listings/create"
              className="px-5 py-2.5 rounded-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold text-xs transition-colors"
            >
              + Post Item for Swap
            </Link>
            <Link
              href="/listings"
              className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                  Loop #{cycle.id}
                </span>
                <span className="text-xs text-emerald-700 font-bold">{cycle.estimatedDate}</span>
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">
                Live 3-Party Trade Chain ({cycles.length} {cycles.length === 1 ? "Match" : "Matches"})
              </h2>
            </div>

            <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Ready for Direct Coordination
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cycle.nodes.map((node, index) => {
              const nextNode = cycle.nodes[(index + 1) % cycle.nodes.length];
              const isApproved = approvedIds[node.userId] || node.hasApproved;
              return (
                <div
                  key={node.userId + index}
                  className="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Trader {index + 1}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900">{node.userName}</h3>
                      <span className="text-[11px] text-slate-500">{node.userKebele}</span>
                    </div>
                    {currentUser?.id === node.userId && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                        You
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Offers</span>
                    <div className="flex items-center gap-2.5">
                      <img
                        src={node.offeringItem.image}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                      />
                      <div>
                        <div className="font-bold text-xs text-slate-900 line-clamp-1">
                          {node.offeringItem.title}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {node.offeringItem.value.toLocaleString()} ETB
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                      <span>Trades with {nextNode.userName}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Receives</span>
                    <div className="font-bold text-xs text-slate-900 line-clamp-1">
                      {node.receivingItem.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {node.receivingItem.value.toLocaleString()} ETB
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/trades/new?target=${node.receivingItem.id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-[#0f172a] hover:bg-slate-800 text-white font-bold text-xs"
                    >
                      Propose Deal
                    </Link>
                    <Link
                      href={`/messages?listing=${node.receivingItem.id}`}
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                      title="Message Trader"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </Link>
                  </div>

                  {currentUser?.id === node.userId && !isApproved && (
                    <button
                      type="button"
                      onClick={() => setApprovedIds((p) => ({ ...p, [node.userId]: true }))}
                      className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Confirm Interest</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Barter-Eligible Items Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Live Items Open for Direct Swap ({barterListings.length})
            </h2>
            <p className="text-xs text-slate-500">
              Pick any item below to start a multi-item barter bundle + cash top-up proposal
            </p>
          </div>
        </div>

        {barterListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No swap-enabled listings available right now. Post an item with Barter enabled to get started!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {barterListings.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col justify-between space-y-3 shadow-xs hover:border-amber-400/60 transition-all"
              >
                <div className="space-y-2.5">
                  <Link href={`/listings/${item.id}`} className="block relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100">
                    <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                      <Repeat className="w-3 h-3" /> Swap
                    </span>
                  </Link>
                  <div>
                    <h3 className="font-black text-sm text-slate-900 line-clamp-1">{item.title}</h3>
                    <div className="text-sm font-black text-[#0f172a] font-mono mt-0.5">
                      {item.price.toLocaleString()} ETB
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-amber-500" />
                      <span>{item.kebele}, {item.city}</span>
                      <span>&bull;</span>
                      <span>{item.seller.name}</span>
                    </div>
                    {item.wishlist && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1 mt-2 line-clamp-1 font-semibold">
                        Wants: {item.wishlist}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/trades/new?target=${item.id}`}
                    className="py-2 rounded-xl bg-[#0f172a] hover:bg-slate-800 text-white text-xs font-bold text-center"
                  >
                    Propose Swap
                  </Link>
                  <Link
                    href={`/messages?listing=${item.id}`}
                    className="py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold text-center"
                  >
                    Message Seller
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Meetup Safety Footer */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-700">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            <strong className="text-slate-900">Safe Direct P2P Exchange:</strong> Always inspect devices in person at a busy commercial landmark or bank branch before swapping.
          </span>
        </div>
        <Link href="/safety" className="text-xs font-bold text-[#0f172a] hover:underline whitespace-nowrap">
          Read Safety Guide &rarr;
        </Link>
      </div>
    </div>
  );
}
