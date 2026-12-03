"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Repeat,
  RefreshCw,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    usersCount: 0,
    listingsCount: 0,
    activeListingsCount: 0,
    tradesCount: 0,
    messagesCount: 0,
    reviewsCount: 0,
  });
  const [recentTrades, setRecentTrades] = useState<any[]>([]);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.stats) {
          setStats(data.stats);
          setRecentTrades(data.recentTrades || []);
        }
      })
      .catch(() => {});
  }, []);

  const handleTriggerScan = async () => {
    setScanMessage("Scanning live barter listings for 3-way circular loops...");
    try {
      const res = await fetch("/api/swaps/match");
      const data = await res.json();
      setScanMessage(
        `Scan complete: Scanned ${data.barterPoolCount ?? 0} barter-eligible listings and found ${data.totalCyclesFound ?? 0} 3-way circular trade loops.`
      );
    } catch {
      setScanMessage("Could not reach swap matcher endpoint.");
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-300 bg-blue-950/80 px-2.5 py-0.5 rounded-full border border-blue-700/50">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            Operations Command Center
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mt-1">
            Sefed Market Operations Command
          </h1>
          <p className="text-xs text-[#a89078]">
            Real-time database overview of Ethiopian listings, user accounts, direct messages, and P2P barter deals
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/escrow"
            className="px-3.5 py-2 rounded-xl bg-blue-950/80 hover:bg-blue-900 text-blue-300 font-bold text-xs border border-blue-700/50 shadow-xs transition-colors"
          >
            P2P Deals ({stats.tradesCount})
          </Link>
          <Link
            href="/"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-[#2a1a0f] hover:bg-[#382416] text-[#c2ab94] hover:text-white font-bold text-xs border border-[#442c1c] transition-colors"
          >
            View Customer Site &rarr;
          </Link>
        </div>
      </div>

      {/* KPI Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/admin/listings"
          className="bg-[#24170f] p-4 rounded-2xl border border-[#3a271a] shadow-2xs hover:border-[#52361f] transition-all group"
        >
          <span className="text-[10px] font-bold text-[#8c6b51] block uppercase tracking-wider">Live Listings</span>
          <div className="text-2xl font-black text-white mt-1 group-hover:text-blue-300 transition-colors">
            {stats.listingsCount}
          </div>
          <span className="text-[10px] text-emerald-400 font-semibold">
            {stats.activeListingsCount} available right now
          </span>
        </Link>

        <Link
          href="/admin/users"
          className="bg-[#24170f] p-4 rounded-2xl border border-[#3a271a] shadow-2xs hover:border-[#52361f] transition-all group"
        >
          <span className="text-[10px] font-bold text-[#8c6b51] block uppercase tracking-wider">Registered Users</span>
          <div className="text-2xl font-black text-amber-300 mt-1 font-mono">
            {stats.usersCount}
          </div>
          <span className="text-[10px] text-blue-400 font-semibold">Verified SQLite accounts</span>
        </Link>

        <Link
          href="/admin/escrow"
          className="bg-[#24170f] p-4 rounded-2xl border border-[#3a271a] shadow-2xs hover:border-[#52361f] transition-all group"
        >
          <span className="text-[10px] font-bold text-[#8c6b51] block uppercase tracking-wider">Barter &amp; Offers</span>
          <div className="text-2xl font-black text-white mt-1 font-mono">
            {stats.tradesCount}
          </div>
          <span className="text-[10px] text-emerald-400 font-semibold">Direct P2P proposals</span>
        </Link>

        <div className="bg-[#24170f] p-4 rounded-2xl border border-[#3a271a] shadow-2xs">
          <span className="text-[10px] font-bold text-[#8c6b51] block uppercase tracking-wider">Direct Messages</span>
          <div className="text-2xl font-black text-white mt-1 font-mono">
            {stats.messagesCount}
          </div>
          <span className="text-[10px] text-[#a89078] font-semibold">
            {stats.reviewsCount} seller reviews recorded
          </span>
        </div>
      </div>

      {/* Circular Barter Scan Trigger */}
      <div className="bg-[#24170f] rounded-2xl border border-[#3a271a] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <Repeat className="w-4 h-4 text-amber-400" />
            Live 3-Way Circular Swap Matcher
          </h2>
          <p className="text-xs text-[#a89078]">
            Scan active barter-enabled listings in SQLite for closed 3-party exchange loops.
          </p>
          {scanMessage && (
            <p className="text-xs font-bold text-emerald-400 pt-1">{scanMessage}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleTriggerScan}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Run Live Scan</span>
        </button>
      </div>

      {/* Recent Direct P2P Deals Table */}
      <div className="bg-[#24170f] rounded-2xl border border-[#3a271a] overflow-hidden">
        <div className="p-4 border-b border-[#3a271a] flex items-center justify-between">
          <h2 className="text-sm font-black text-white">Recent P2P Barter Proposals &amp; Cash Offers</h2>
          <Link href="/admin/escrow" className="text-xs font-bold text-blue-400 hover:underline">
            View All &rarr;
          </Link>
        </div>

        {recentTrades.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8c6b51]">
            No barter proposals or cash offers have been submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1b120c] text-[#8c6b51] border-b border-[#3a271a]">
                <tr>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Item</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Type</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Buyer &rarr; Seller</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Amount / Top-Up</th>
                  <th className="p-3.5 font-bold uppercase text-[10px]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3a271a] text-[#e7dccf]">
                {recentTrades.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#2c1d13]">
                    <td className="p-3.5 font-bold text-white">{tx.itemTitle}</td>
                    <td className="p-3.5 font-mono text-amber-300">{tx.offerType}</td>
                    <td className="p-3.5">
                      {tx.initiatorName} &rarr; {tx.receiverName}
                    </td>
                    <td className="p-3.5 font-mono">
                      {tx.offerType === "CASH_OFFER"
                        ? `${Number(tx.offeredCashAmount).toLocaleString()} ETB`
                        : `${Number(tx.cashTopUpAmount).toLocaleString()} ETB top-up`}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded bg-[#140c07] border border-[#3a271a] text-[10px] font-bold">
                        {tx.status}
                      </span>
                    </td>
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
