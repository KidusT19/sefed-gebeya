"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export default function AdminDirectDealsPage() {
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setTrades(data.recentTrades || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/70 px-2.5 py-0.5 rounded-full border border-emerald-700/40">
            <ShieldCheck className="w-3.5 h-3.5" />
            Direct P2P Deals Monitor
          </div>
          <h1 className="text-2xl font-black text-white mt-1">Direct P2P Barter &amp; Offer Ledger</h1>
          <p className="text-xs text-[#a89078]">
            100% peer-to-peer deal tracking — payments and handovers happen directly between buyers and sellers.
          </p>
        </div>

        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2a1a0f] text-[#c2ab94] hover:text-white text-xs font-bold border border-[#442c1c]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </Link>
      </div>

      <div className="bg-[#24170f] rounded-2xl border border-[#3a271a] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#8c6b51]">Loading deals from SQLite...</div>
        ) : trades.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8c6b51]">
            No P2P deals or offers recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1b120c] text-[#8c6b51] border-b border-[#3a271a]">
                <tr>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Deal ID</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Listing</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Parties</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Landmark</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Terms</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3a271a] text-[#e7dccf]">
                {trades.map((t) => (
                  <tr key={t.id} className="hover:bg-[#2c1d13]">
                    <td className="p-3.5 font-mono text-amber-300">{t.id.slice(0, 8)}</td>
                    <td className="p-3.5 font-bold text-white">{t.itemTitle}</td>
                    <td className="p-3.5">
                      {t.initiatorName} &rarr; {t.receiverName}
                    </td>
                    <td className="p-3.5 text-[#a89078]">{t.meetupLandmark}</td>
                    <td className="p-3.5 font-mono">
                      {t.offerType === "CASH_OFFER"
                        ? `${Number(t.offeredCashAmount).toLocaleString()} ETB`
                        : `${Number(t.cashTopUpAmount).toLocaleString()} ETB top-up`}
                    </td>
                    <td className="p-3.5 font-bold">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
