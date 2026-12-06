"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  Smartphone,
  Mail,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useMarketplace, ActiveUser } from "@/context/MarketplaceContext";
import SefedLogo from "@/components/SefedLogo";
import SefedWatermarkBackground from "@/components/landing/SefedWatermarkBackground";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/dashboard";

  const { login, showToast } = useMarketplace();

  // Login Method: "phone" (Mobile first default for Ethiopia) | "email"
  const [loginMethod, setLoginMethod] = useState<"phone" | "email">("phone");

  // Form inputs
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    // Validate inputs
    if (loginMethod === "email") {
      if (!email.trim() || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address.");
        setIsSubmitting(false);
        return;
      }
    } else {
      const cleanDigits = phone.replace(/\D/g, "");
      if (cleanDigits.length < 9) {
        setErrorMessage("Please enter a valid 9-digit Ethiopian mobile number (e.g. 911 234 567 or 712 345 678).");
        setIsSubmitting(false);
        return;
      }
    }

    if (!password || password.length < 4) {
      setErrorMessage("Please enter your password (minimum 4 characters).");
      setIsSubmitting(false);
      return;
    }

    try {
      const cleanDigits = phone.replace(/\D/g, "").replace(/^0/, "");
      const formattedPhone = `+251${cleanDigits}`;

      const payload =
        loginMethod === "email"
          ? { email: email.trim().toLowerCase(), password }
          : { phone: formattedPhone, password };

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success && data.user) {
        const loggedUser: ActiveUser = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email || (loginMethod === "email" ? email.trim() : undefined),
          phone: data.user.phone || formattedPhone,
          role: data.user.role || "BUYER",
          city: data.user.city || "Addis Ababa",
          kebele: data.user.kebele || "Bole",
          landmark: data.user.landmark || undefined,
          avatarUrl: data.user.avatarUrl || "",
          businessName: data.user.businessName || undefined,
          bio: data.user.bio || undefined,
          preferredLanguage: data.user.preferredLanguage || undefined,
          rating: data.user.rating || 5.0,
          completedTrades: data.user.completedTrades || 0,
          walletBalance: 0,
          memberSince: data.user.memberSince || "2026",
          verificationStatus: data.user.verificationStatus || "VERIFIED",
          sellerTier: data.user.role === "MERCHANT" ? "Verified Seller" : "Individual Trader",
        };

        login(loggedUser);
        showToast(`Welcome back, ${loggedUser.name}!`, "success");
        router.push(redirectUrl);
      } else {
        setErrorMessage(data.error || "Invalid credentials. Please check your phone/email and password.");
      }
    } catch {
      setErrorMessage("Unable to connect to authentication service. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const [resetLinkNotice, setResetLinkNotice] = useState<string | null>(null);

  const handleForgotPassword = async () => {
    setErrorMessage(null);
    setResetLinkNotice(null);

    if (loginMethod === "email") {
      if (!email.trim() || !email.includes("@")) {
        setErrorMessage("Please enter your registered email address first.");
        return;
      }
    } else {
      const digits = phone.replace(/\D/g, "").replace(/^0/, "");
      if (digits.length < 9) {
        setErrorMessage("Please enter your 9-digit Ethiopian mobile number first.");
        return;
      }
    }

    try {
      const cleanDigits = phone.replace(/\D/g, "").replace(/^0/, "");
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          loginMethod === "email"
            ? { email: email.trim().toLowerCase() }
            : { phone: `+251${cleanDigits}` }
        ),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || "Reset instructions issued.", "info");
        if (data.devResetUrl) {
          setResetLinkNotice(data.devResetUrl);
        }
      } else {
        setErrorMessage(data.error || "Unable to issue reset token.");
      }
    } catch {
      setErrorMessage("Network error requesting password reset.");
    }
  };

  const signupLink = `/auth/signup${redirectUrl !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectUrl)}` : ""}`;

  return (
    <div className="relative min-h-[85vh] flex flex-col justify-center py-8 px-4 sm:px-6">
      {/* Authentic Ethiopian Sefed Watermark */}
      <SefedWatermarkBackground opacity={0.16} blur="md" />

      <div className="relative z-10 max-w-md w-full mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <SefedLogo size="lg" showTagline={true} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Sign In to Your Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xs mx-auto font-medium">
            Manage your listings, barter deals, direct messages, and saved ads
          </p>
        </div>

        {/* Informative Redirect Notice for Protected Features */}
        {redirectUrl === "/listings/create" ? (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2.5 shadow-xs">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong className="block font-black text-amber-950">Registration Required to Post Free Ads</strong>
              <span>Sign in or create a free account to publish your product with verified buyer trust.</span>
            </div>
          </div>
        ) : redirectUrl !== "/dashboard" && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-semibold flex items-center gap-2.5 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Sign in required to access this feature and protect your personal information.</span>
          </div>
        )}

        {/* Main Login Card */}
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold animate-in fade-in duration-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {resetLinkNotice && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold space-y-1.5">
              <div>Password reset token generated (valid for 30 minutes):</div>
              <Link
                href={resetLinkNotice}
                className="inline-flex items-center gap-1 font-black text-[#0f172a] underline"
              >
                Open Password Reset Page &rarr;
              </Link>
            </div>
          )}

          {/* Login Method Tabs: Phone (Default for Ethiopia) vs Email */}
          <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setLoginMethod("phone");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                loginMethod === "phone"
                  ? "bg-white text-[#0f172a] shadow-xs font-black"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-4 h-4 text-slate-700" />
              <span>Phone Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMethod("email");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                loginMethod === "email"
                  ? "bg-white text-[#0f172a] shadow-xs font-black"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Mail className="w-4 h-4 text-slate-700" />
              <span>Email Login</span>
            </button>
          </div>

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Phone Method Input (Ethiopian Mobile Number) */}
            {loginMethod === "phone" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Ethiopian Mobile Number
                  </label>
                  <span className="text-[10px] font-semibold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Ethio Telecom &amp; Safaricom
                  </span>
                </div>
                <div className="flex rounded-xl bg-slate-50 border border-slate-200 focus-within:border-[#0f172a] focus-within:ring-2 focus-within:ring-[#0f172a]/20 overflow-hidden transition-all">
                  <div className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 border-r border-slate-200 text-xs font-mono font-bold text-slate-700 shrink-0">
                    <span>🇪🇹</span>
                    <span>+251</span>
                  </div>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="911 234 567 or 712 345 678"
                    autoComplete="tel"
                    className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Enter your 9-digit phone starting with 9 (Ethio Telecom) or 7 (Safaricom)
                </span>
              </div>
            )}

            {/* Email Method Input */}
            {loginMethod === "email" && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            )}

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">Password</label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] font-bold text-[#0f172a] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0f172a] border-slate-300 focus:ring-[#0f172a] cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-600">Remember this device</span>
              </label>
            </div>

            {/* Submit Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] py-3.5 rounded-full bg-[#0f172a] hover:bg-[#1e293b] active:scale-[0.99] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10 transition-all cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{isSubmitting ? "Signing In..." : "Sign In to Sefed Market"}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>

          {/* Link to Register */}
          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            <span>New to Sefed Market? </span>
            <Link href={signupLink} className="font-black text-[#0f172a] hover:underline">
              Create Free Account &rarr;
            </Link>
          </div>
        </div>

        {/* Security Assurance Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-slate-600 font-medium text-center">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Protected by 256-Bit SSL</span>
          </div>
          <span className="hidden sm:inline text-slate-300">&bull;</span>
          <span>Direct In-Person Landmark Deals &amp; Barter</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-[#0f172a]">Loading Sefed Login...</div>}>
      <LoginContent />
    </Suspense>
  );
}
