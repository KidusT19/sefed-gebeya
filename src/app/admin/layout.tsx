"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import { useMarketplace } from "@/context/MarketplaceContext";
import { ShieldAlert, Lock, ArrowLeft } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthReady, isLoggedIn, currentUser } = useMarketplace();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isAuthReady && !isLoggedIn) {
      router.replace("/auth/login?redirect=/admin");
    }
  }, [isAuthReady, isLoggedIn, router]);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#170e08] text-[#f4ece1] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-[#c2ab94]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#170e08] text-[#f4ece1] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#24170f] border border-[#3a271a] rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-950/60 text-amber-400 mx-auto flex items-center justify-center border border-amber-700/40">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-white">Administrator Sign-In Required</h1>
          <p className="text-xs text-[#a89078]">
            Please sign in with an administrator account to access the Sefed Operations Console.
          </p>
          <Link
            href="/auth/login?redirect=/admin"
            className="inline-block px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
          >
            Sign In to Continue
          </Link>
        </div>
      </div>
    );
  }

  if (currentUser?.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-[#170e08] text-[#f4ece1] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#24170f] border border-rose-900/50 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-950/60 text-rose-400 mx-auto flex items-center justify-center border border-rose-700/40">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-white">403 — Administrator Access Required</h1>
          <p className="text-xs text-[#a89078] leading-relaxed">
            Your account (<strong>{currentUser?.name}</strong>, role: <code>{currentUser?.role}</code>) does not have moderator or administrator permissions.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2a1a0f] hover:bg-[#382416] text-white font-bold text-xs border border-[#442c1c]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Marketplace</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#170e08] text-[#f4ece1] flex">
      {/* Standalone Admin Sidebar */}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        <AdminHeader onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
