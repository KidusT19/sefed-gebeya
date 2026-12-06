"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle,
  XCircle,
  Star,
  Phone,
  RefreshCw,
  ShieldAlert,
  BadgeCheck,
} from "lucide-react";

interface AdminUserRow {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: string;
  city: string;
  kebele?: string;
  avatarUrl?: string;
  businessName?: string;
  verificationStatus: string;
  kycDocType?: string;
  kycDocNumber?: string;
  kycRejectionReason?: string;
  isSuspended: boolean;
  rating: number;
  completedTrades: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/users");
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateUser = async (
    targetUserId: string,
    payload: {
      verificationStatus?: string;
      kycRejectionReason?: string;
      isSuspended?: boolean;
    },
    successText: string
  ) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, ...payload }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === targetUserId ? { ...u, ...data.user } : u))
        );
        setStatusMessage(successText);
      } else {
        setStatusMessage(data.error || "Could not update user.");
      }
    } catch {
      setStatusMessage("Network error updating user.");
    }
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.kebele && u.kebele.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-white">User Directory &amp; KYC Moderation</h1>
            <span className="text-xs bg-[#2a1a0f] text-blue-300 px-2.5 py-0.5 rounded-full border border-[#442c1c] font-mono">
              {users.length} Registered Accounts
            </span>
          </div>
          <p className="text-xs text-[#a89078] mt-1">
            Review seller verification documents, approve badges, and moderate suspended accounts
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={isLoading}
          className="p-2 rounded-xl bg-[#2a1a0f] hover:bg-[#382416] text-[#c2ab94] hover:text-white border border-[#442c1c] transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh Database</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 text-xs font-bold">
          {statusMessage}
        </div>
      )}

      {/* Filter and Search */}
      <div className="bg-[#24170f] p-4 rounded-2xl border border-[#3a271a] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8c6b51] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, email, or kebele..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#19100a] border border-[#442c1c] text-xs text-white placeholder-[#8c6b51] focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {["ALL", "MERCHANT", "BUYER", "ADMIN"].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                roleFilter === r
                  ? "bg-[#332014] text-white border border-[#52361f]"
                  : "text-[#8c6b51] hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((user) => (
          <div
            key={user.id}
            className="bg-[#24170f] p-5 rounded-2xl border border-[#3a271a] space-y-4 shadow-2xs hover:border-[#52361f] transition-all flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.avatarUrl && !user.avatarUrl.includes("images.unsplash.com") ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#442c1c] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#140c07] text-amber-400 border-2 border-[#442c1c] flex items-center justify-center font-black text-sm shrink-0">
                      {user.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold text-white text-sm truncate">{user.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-[#a89078] mt-0.5">
                      <Phone className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="font-mono truncate">{user.phone}</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider shrink-0 ${
                    user.role === "MERCHANT"
                      ? "bg-blue-950 text-blue-300 border-blue-700/60"
                      : user.role === "ADMIN"
                      ? "bg-amber-950 text-amber-300 border-amber-700/60"
                      : "bg-emerald-950 text-emerald-300 border-emerald-700/60"
                  }`}
                >
                  {user.role}
                </span>
              </div>

              <div className="bg-[#19100a] p-3 rounded-xl border border-[#3a271a] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#8c6b51]">
                  <span>City / Kebele:</span>
                  <span className="text-white font-semibold">
                    {user.kebele || "Central"}, {user.city}
                  </span>
                </div>
                <div className="flex justify-between text-[#8c6b51]">
                  <span>Reputation:</span>
                  <span className="text-amber-300 font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>
                      {user.rating} ({user.completedTrades} deals)
                    </span>
                  </span>
                </div>
                <div className="flex justify-between text-[#8c6b51]">
                  <span>KYC Status:</span>
                  <span
                    className={`font-bold ${
                      user.verificationStatus === "VERIFIED"
                        ? "text-emerald-400"
                        : user.verificationStatus === "PENDING"
                        ? "text-amber-300"
                        : user.verificationStatus === "REJECTED"
                        ? "text-rose-400"
                        : "text-[#a89078]"
                    }`}
                  >
                    {user.verificationStatus}
                  </span>
                </div>
                {user.kycDocType && (
                  <div className="flex justify-between text-[#8c6b51]">
                    <span>Submitted Doc:</span>
                    <span className="text-white font-mono text-[11px]">
                      {user.kycDocType} #{user.kycDocNumber}
                    </span>
                  </div>
                )}
                {user.isSuspended && (
                  <div className="text-rose-400 font-black pt-1 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Account Suspended</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {/* Moderation Actions */}
              <div className="flex flex-wrap gap-1.5">
                {user.verificationStatus !== "VERIFIED" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateUser(
                        user.id,
                        { verificationStatus: "VERIFIED" },
                        `${user.name} marked as Verified Seller.`
                      )
                    }
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-900/70 hover:bg-emerald-800 text-emerald-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>Verify KYC</span>
                  </button>
                )}
                {user.verificationStatus === "PENDING" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateUser(
                        user.id,
                        { verificationStatus: "REJECTED", kycRejectionReason: "Document unclear or invalid" },
                        `${user.name} KYC rejected.`
                      )
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}
                {user.role !== "ADMIN" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateUser(
                        user.id,
                        { isSuspended: !user.isSuspended },
                        `${user.name} ${user.isSuspended ? "restored" : "suspended"}.`
                      )
                    }
                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                      user.isSuspended
                        ? "bg-blue-950 border-blue-700 text-blue-300"
                        : "bg-[#19100a] border-[#442c1c] text-rose-300 hover:bg-rose-950/60"
                    }`}
                  >
                    {user.isSuspended ? "Restore" : "Suspend"}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#3a271a]">
                <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Direct P2P</span>
                </span>
                <Link
                  href={`/seller/${user.id}`}
                  target="_blank"
                  className="text-blue-400 hover:underline font-bold"
                >
                  Public Profile &rarr;
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
