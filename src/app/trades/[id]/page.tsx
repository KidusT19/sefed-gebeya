"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMarketplace } from "@/context/MarketplaceContext";
import {
  Repeat,
  ArrowLeftRight,
  ShieldCheck,
  CheckCircle,
  ArrowLeft,
  MapPin,
  Phone,
  MessageSquare,
  XCircle,
  Edit3,
  Layers,
} from "lucide-react";

export default function TradeDealRoomPage() {
  const router = useRouter();
  const params = useParams();
  const tradeId = (params?.id as string) || "";

  const { currentUser, isLoggedIn, showToast } = useMarketplace();
  const [trade, setTrade] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCounterModal, setShowCounterModal] = useState(false);
  const [counterInput, setCounterInput] = useState("0");
  const [counterNotes, setCounterNotes] = useState("");

  useEffect(() => {
    if (!tradeId) {
      setIsLoading(false);
      return;
    }
    fetch(`/api/trades/${encodeURIComponent(tradeId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.trade) {
          setTrade(data.trade);
          setCounterInput(String(data.trade.cashTopUpAmount ?? 0));
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [tradeId]);

  const updateTradeStatus = async (
    nextStatus: string,
    extra?: { cashTopUpAmount?: number; notes?: string }
  ) => {
    if (!trade) return;
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/trades/${trade.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          status: nextStatus,
          ...extra,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.trade) {
        setTrade(data.trade);
        showToast(`Trade updated: ${nextStatus}`, "success");
      } else {
        showToast(data.error || "Could not update trade.", "error");
      }
    } catch {
      showToast("Network error updating trade.", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCounterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTradeStatus("COUNTERED", {
      cashTopUpAmount: Number(counterInput) || 0,
      notes: counterNotes.trim() || trade?.notes || "",
    });
    setShowCounterModal(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 animate-pulse shadow-inner">
          <Repeat className="w-8 h-8 animate-spin" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Loading Trade Deal Room...</h2>
        <p className="text-xs text-slate-500 font-medium">Retrieving bilateral swap details...</p>
      </div>
    );
  }

  if (!trade) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">No Active Deal Room Found</h2>
        <p className="text-xs text-slate-500">
          There is no bilateral trade proposal matching this ID.
        </p>
        <Link
          href="/dashboard?tab=trades"
          className="inline-block px-5 py-2.5 bg-[#0f172a] text-white text-xs font-bold rounded-full"
        >
          Back to Barter &amp; Deals
        </Link>
      </div>
    );
  }

  const targetItem = trade.targetListing;
  const offeredItems: any[] = trade.offeredItems || [];
  const totalOfferedGoodsValue = offeredItems.reduce((acc, item) => acc + (item.price || 0), 0);
  const topUpAmount = Number(trade.cashTopUpAmount) || 0;
  const isReceiver = isLoggedIn && currentUser?.id === trade.receiverId;
  const isInitiator = isLoggedIn && currentUser?.id === trade.initiatorId;
  const partner = isReceiver ? trade.initiator : trade.receiver;

  const statusColors: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-800 border-amber-200",
    COUNTERED: "bg-blue-50 text-blue-800 border-blue-200",
    ACCEPTED: "bg-emerald-50 text-emerald-800 border-emerald-200",
    COMPLETED: "bg-emerald-100 text-emerald-900 border-emerald-300",
    DECLINED: "bg-rose-50 text-rose-700 border-rose-200",
    CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4 px-4 pb-20">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard?tab=trades"
          className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-black font-bold bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Barter &amp; Deals
        </Link>
        <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200 font-mono">
          Deal #{trade.id.slice(0, 8)}
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Repeat className="w-6 h-6 text-amber-500" />
              Bilateral Swap Deal Room
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Between <strong>{trade.initiator.name}</strong> (Proposer) and{" "}
              <strong>{trade.receiver.name}</strong> (Seller)
            </p>
          </div>

          <span
            className={`text-xs font-black px-3 py-1 rounded-full border ${
              statusColors[trade.status] || statusColors.PENDING
            }`}
          >
            {trade.status}
          </span>
        </div>

        {/* Both Sides Side-by-Side */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
          {/* Offered Items */}
          <div className="md:col-span-5 p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              Offered by {trade.initiator.name} ({offeredItems.length})
            </span>
            {offeredItems.length === 0 ? (
              <div className="text-xs text-slate-500 font-medium py-2">Pure Cash Offer (no swap items)</div>
            ) : (
              <div className="space-y-2">
                {offeredItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <img
                      src={item.images?.[0]}
                      alt=""
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-xs text-slate-900 truncate">{item.title}</h3>
                      <div className="text-xs font-black text-[#0f172a] font-mono">
                        {item.price.toLocaleString()} ETB
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="text-[11px] font-bold text-slate-600 pt-1">
              Goods Total: <span className="text-slate-900 font-mono">{totalOfferedGoodsValue.toLocaleString()} ETB</span>
            </div>
          </div>

          {/* Exchange Arrow */}
          <div className="md:col-span-1 flex justify-center py-2">
            <div className="w-9 h-9 rounded-full bg-[#0f172a] text-amber-400 flex items-center justify-center shadow-xs">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>

          {/* Target Item */}
          <div className="md:col-span-5 p-4 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-2.5">
            <span className="text-[10px] font-black text-amber-900 uppercase tracking-wider block">
              Requested from {trade.receiver.name}
            </span>
            <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-amber-200/80">
              <img
                src={targetItem.images?.[0]}
                alt=""
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-bold text-xs text-slate-900 truncate">{targetItem.title}</h3>
                <div className="text-sm font-black text-[#0f172a] font-mono mt-0.5">
                  {targetItem.price.toLocaleString()} ETB
                </div>
                <span className="text-[10px] text-slate-500">
                  {targetItem.kebele}, {targetItem.city}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cash Top-Up & Meetup Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Cash Difference (Direct P2P)</span>
            <div className="text-base font-black text-[#0f172a] font-mono">
              {topUpAmount > 0
                ? `+${topUpAmount.toLocaleString()} ETB (${trade.initiator.name} pays ${trade.receiver.name})`
                : topUpAmount < 0
                ? `${Math.abs(topUpAmount).toLocaleString()} ETB (${trade.receiver.name} pays ${trade.initiator.name})`
                : "0 ETB (Even Swap)"}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-500" /> Safe Meetup Landmark
            </span>
            <div className="text-xs font-bold text-slate-900">
              {trade.meetupLandmark || "Public Commercial Landmark / CBE Branch"}
            </div>
          </div>
        </div>

        {trade.notes && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <strong className="text-slate-900 block mb-1">Proposal Notes:</strong>
            <p className="italic">&ldquo;{trade.notes}&rdquo;</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isReceiver && (trade.status === "PENDING" || trade.status === "COUNTERED") && (
              <>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateTradeStatus("ACCEPTED")}
                  className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Accept Barter Deal</span>
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => setShowCounterModal(true)}
                  className="px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Counter Top-Up</span>
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateTradeStatus("DECLINED")}
                  className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Decline</span>
                </button>
              </>
            )}

            {isInitiator && trade.status === "COUNTERED" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => updateTradeStatus("ACCEPTED")}
                className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Accept Counter Offer</span>
              </button>
            )}

            {isInitiator && (trade.status === "PENDING" || trade.status === "COUNTERED") && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => updateTradeStatus("CANCELLED")}
                className="px-4 py-2.5 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs cursor-pointer"
              >
                Cancel Proposal
              </button>
            )}

            {(isInitiator || isReceiver) && trade.status === "ACCEPTED" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => updateTradeStatus("COMPLETED")}
                className="px-5 py-2.5 rounded-full bg-[#0f172a] hover:bg-slate-800 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Mark Handover Completed</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {partner?.phone && (
              <a
                href={`tel:${partner.phone}`}
                className="px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>Call {partner.name}</span>
              </a>
            )}
            <Link
              href={`/messages?listing=${targetItem.id}`}
              className="px-4 py-2.5 rounded-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              <span>Chat Directly</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Counter Offer Modal */}
      {showCounterModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCounterSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-6 max-w-md w-full space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-black text-slate-900">Propose Counter Top-Up</h3>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Cash Top-Up Amount (ETB paid by {trade.initiator.name})
              </label>
              <input
                type="number"
                value={counterInput}
                onChange={(e) => setCounterInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Counter Note</label>
              <textarea
                rows={2}
                value={counterNotes}
                onChange={(e) => setCounterNotes(e.target.value)}
                placeholder="Explain your counter terms..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdating}
                className="px-5 py-2 rounded-full bg-[#0f172a] text-white text-xs font-black cursor-pointer"
              >
                Send Counter Offer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
