"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ProductListing, PooledRun, VerificationStatus, SellerTier, SellerVerificationDoc } from "@/types/marketplace";
import { MOCK_LISTINGS, MOCK_POOLED_RUNS } from "@/data/mockData";
import { TRANSLATIONS, Language } from "@/data/translations";

export type { Language };

export interface CartItem {
  id: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
  sellerName?: string;
  category?: string;
}

export interface CustomOffer {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  offeredPrice: number;
  sellerName: string;
  sellerPhone: string;
  message: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  date: string;
}

export interface ActiveDelivery {
  id: string;
  trackingCode: string;
  listingTitle: string;
  itemPrice: number;
  deliveryFee: number;
  originMarket: string;
  destinationKebele: string;
  driverName: string;
  driverPlate: string;
  driverPhone: string;
  merchantReleaseOtp: string;
  customerDeliveryOtp: string;
  status: "DISPATCHED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED";
  departureTime: string;
}

export interface ActiveUser {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: "BUYER" | "MERCHANT" | "DRIVER" | "ADMIN";
  city: string;
  kebele?: string;
  landmark?: string;
  avatarUrl?: string;
  rating?: number;
  completedTrades?: number;
  walletBalance: number;
  verificationStatus?: VerificationStatus;
  kycRejectionReason?: string;
  isSuspended?: boolean;
  sellerTier?: SellerTier;
  businessName?: string;
  memberSince?: string;
  bio?: string;
  kebeleIdNumber?: string;
  tradeLicenseNumber?: string;
  tinNumber?: string;
  preferredLanguage?: Language;
  verificationDoc?: SellerVerificationDoc;
}

export const DEFAULT_USER: ActiveUser = {
  id: "guest-user",
  name: "My Account",
  phone: "",
  email: "",
  role: "BUYER",
  city: "Addis Ababa",
  kebele: "Bole",
  avatarUrl: "",
  rating: 5.0,
  completedTrades: 0,
  walletBalance: 0,
  verificationStatus: "UNVERIFIED",
  sellerTier: "Individual Trader",
  memberSince: "2026",
};

export const PRESET_USERS: ActiveUser[] = [
  {
    id: "sel-1",
    name: "Verified Trader",
    phone: "+251911448822",
    email: "trader@sefed.et",
    role: "MERCHANT",
    city: "Addis Ababa",
    kebele: "Bole",
    landmark: "Central Landmark",
    avatarUrl: "",
    rating: 5.0,
    completedTrades: 0,
    walletBalance: 0,
    verificationStatus: "VERIFIED",
    sellerTier: "Verified Seller",
    businessName: "Electronics Store",
    memberSince: "Nov 2024",
    bio: "Certified electronics dealer & device specialist.",
  },
  {
    id: "sel-2",
    name: "Tech Store",
    phone: "+251922771133",
    email: "tech@sefed.et",
    role: "MERCHANT",
    city: "Addis Ababa",
    kebele: "Piassa",
    landmark: "Tech Center",
    avatarUrl: "",
    rating: 5.0,
    completedTrades: 0,
    walletBalance: 0,
    verificationStatus: "OFFICIAL_STORE",
    sellerTier: "Official Merchant",
    businessName: "Tech Store",
    memberSince: "Jan 2024",
    bio: "Official importer of high-end Apple, Dell and HP computers with warranty.",
  },
  {
    id: "sel-3",
    name: "Individual Trader",
    phone: "+251933880011",
    email: "trader2@sefed.et",
    role: "BUYER",
    city: "Hawassa",
    kebele: "Piazza",
    landmark: "Commercial Area",
    avatarUrl: "",
    rating: 5.0,
    completedTrades: 0,
    walletBalance: 0,
    verificationStatus: "UNVERIFIED",
    sellerTier: "Individual Trader",
    memberSince: "March 2025",
    bio: "Student and gadget trader in Hawassa. Verified phone user.",
  },
  {
    id: "sel-4",
    name: "Studio Trader",
    phone: "+251911223344",
    email: "studio@sefed.et",
    role: "BUYER",
    city: "Bahir Dar",
    kebele: "Kebele 04",
    landmark: "Commercial Gate",
    avatarUrl: "",
    rating: 5.0,
    completedTrades: 0,
    walletBalance: 0,
    verificationStatus: "PENDING",
    sellerTier: "Individual Trader",
    businessName: "Studio Gear",
    memberSince: "April 2025",
    bio: "Pro sound engineer trading musical gear and cameras in Bahir Dar.",
  },
  {
    id: "adm-1",
    name: "Sefed Operations Admin",
    phone: "+251900000000",
    email: "admin@sefed.et",
    role: "ADMIN",
    city: "Addis Ababa",
    kebele: "Bole",
    avatarUrl: "",
    rating: 5.0,
    completedTrades: 0,
    walletBalance: 0,
    verificationStatus: "OFFICIAL_STORE",
    sellerTier: "Official Merchant",
    businessName: "Sefed Market Headquarters",
    memberSince: "Jan 2024",
  },
];

export interface ToastNotification {
  id: string;
  message: string;
  type: "success" | "info" | "error";
}

interface MarketplaceContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  currentUser: ActiveUser;
  setCurrentUser: (user: ActiveUser) => void;
  isLoggedIn: boolean;
  isAuthReady: boolean;
  login: (user: ActiveUser) => void;
  logout: () => void;
  switchUserById: (userId: string) => void;
  favorites: string[];
  toggleFavorite: (listingId: string) => void;
  isFavorite: (listingId: string) => boolean;
  listings: ProductListing[];
  addListing: (listing: ProductListing) => void;
  updateListing: (listing: ProductListing) => void;
  deleteListing: (listingId: string) => Promise<void>;
  toggleListingStatus: (listingId: string) => Promise<void>;
  refreshListings: () => Promise<void>;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  removeFromCart: (itemId: string) => void;
  updateCartQuantity: (itemId: string, qty: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  offers: CustomOffer[];
  addOffer: (listingId: string, offeredPrice: number, message: string) => void;
  deliveries: ActiveDelivery[];
  addDelivery: (delivery: Omit<ActiveDelivery, "id" | "trackingCode" | "merchantReleaseOtp" | "customerDeliveryOtp" | "status">) => ActiveDelivery;
  selectedKebele: string;
  setSelectedKebele: (kebele: string) => void;
  updateUserProfile: (updates: Partial<ActiveUser>) => void;
  submitSellerVerification: (doc: Omit<SellerVerificationDoc, "submittedAt" | "status">) => void;
  unreadSendersCount: number;
  refreshUnreadCount: () => Promise<void>;
  toast: ToastNotification | null;
  showToast: (message: string, type?: "success" | "info" | "error") => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedKebele, setSelectedKebele] = useState<string>("All Ethiopia");
  const [currentUser, setCurrentUser] = useState<ActiveUser>(DEFAULT_USER);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [listings, setListings] = useState<ProductListing[]>([]);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [unreadSendersCount, setUnreadSendersCount] = useState<number>(0);

  // Poll and refresh distinct unread senders count
  const refreshUnreadCount = useCallback(async () => {
    if (!currentUser?.id) {
      setUnreadSendersCount(0);
      return;
    }
    try {
      const res = await fetch(`/api/messages?userId=${currentUser.id}`);
      const data = await res.json();
      if (data.success && typeof data.unreadSendersCount === "number") {
        setUnreadSendersCount(data.unreadSendersCount);
      }
    } catch {}
  }, [currentUser?.id]);

  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) {
      setUnreadSendersCount(0);
      return;
    }
    refreshUnreadCount();
    const interval = setInterval(refreshUnreadCount, 4000);
    return () => clearInterval(interval);
  }, [isLoggedIn, currentUser?.id, refreshUnreadCount]);

  // Persistent language setter
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("sefed_language", lang);
    } catch {}
    if (isLoggedIn && currentUser?.id && currentUser.id !== "guest-user") {
      fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: currentUser.id, preferredLanguage: lang }),
      }).catch(() => {});
    }
  };

  // Persistent shopping cart state
  const [cart, setCart] = useState<CartItem[]>([]);

  // Load listings from API
  const refreshListings = useCallback(async () => {
    try {
      const res = await fetch("/api/listings");
      const data = await res.json();
      if (data.success && Array.isArray(data.listings)) {
        const sanitized = data.listings.map((item: ProductListing) => ({
          ...item,
          seller: {
            ...item.seller,
            avatar: item.seller.avatar?.includes("images.unsplash.com") ? "" : (item.seller.avatar || ""),
          },
        }));
        setListings(sanitized);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshListings();
  }, [refreshListings]);

  const showToast = (message: string, type: "success" | "info" | "error" = "success") => {
    const id = `toast-${Date.now()}`;
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  };

  const addListing = (newListing: ProductListing) => {
    const listingWithStatus: ProductListing = {
      ...newListing,
      status: newListing.status || "ACTIVE",
      seller: {
        ...newListing.seller,
        avatar: newListing.seller.avatar?.includes("images.unsplash.com") ? "" : (newListing.seller.avatar || ""),
      },
    };
    setListings((prev) => [listingWithStatus, ...prev]);
    try {
      const stored = JSON.parse(localStorage.getItem("sefed_user_created_listings") || "[]");
      if (!stored.includes(listingWithStatus.id)) {
        localStorage.setItem("sefed_user_created_listings", JSON.stringify([listingWithStatus.id, ...stored]));
      }
    } catch {}
    showToast(`✓ Listing "${newListing.title.slice(0, 24)}..." published to marketplace feed!`, "success");
  };

  const updateListing = (updatedListing: ProductListing) => {
    setListings((prev) => prev.map((l) => (l.id === updatedListing.id ? updatedListing : l)));
  };

  const deleteListing = async (listingId: string) => {
    try {
      const res = await fetch(`/api/listings/${listingId}?userId=${encodeURIComponent(currentUser.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Could not delete listing.", "error");
        return;
      }
      setListings((prev) => prev.filter((l) => l.id !== listingId));
      try {
        const stored = JSON.parse(localStorage.getItem("sefed_user_created_listings") || "[]");
        localStorage.setItem(
          "sefed_user_created_listings",
          JSON.stringify(stored.filter((id: string) => id !== listingId))
        );
      } catch {}
      showToast("Listing permanently removed.", "info");
    } catch {
      showToast("Network error while deleting listing.", "error");
    }
  };

  const toggleListingStatus = async (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    const nextStatus = target?.status === "SOLD" ? "ACTIVE" : "SOLD";
    setListings((prev) =>
      prev.map((l) => (l.id === listingId ? { ...l, status: nextStatus } : l))
    );
    try {
      await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id, status: nextStatus }),
      });
      showToast(`Listing marked as ${nextStatus === "SOLD" ? "Sold" : "Active"}.`, "success");
    } catch {
      showToast("Failed to save listing status.", "error");
    }
  };

  // Cart operations
  const addToCart = (item: Omit<CartItem, "quantity">, qty: number = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      let updated: CartItem[];
      if (existing) {
        updated = prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + qty } : i
        );
      } else {
        updated = [...prev, { ...item, quantity: qty }];
      }
      try {
        localStorage.setItem("sefed_cart", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast(`✓ Added "${item.title.slice(0, 20)}..." to your cart!`, "success");
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const updated = prev.filter((i) => i.id !== itemId);
      try {
        localStorage.setItem("sefed_cart", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    showToast("Item removed from cart", "info");
  };

  const updateCartQuantity = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) => {
      const updated = prev.map((i) => (i.id === itemId ? { ...i, quantity: qty } : i));
      try {
        localStorage.setItem("sefed_cart", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.removeItem("sefed_cart");
    } catch {}
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const login = (user: ActiveUser) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    if (user.preferredLanguage) {
      setLanguage(user.preferredLanguage);
    }
    try {
      localStorage.setItem("sefed_current_user", JSON.stringify(user));
      localStorage.setItem("sefed_is_logged_in", "true");
    } catch {}
    showToast(`✓ Welcome back, ${user.name}!`, "success");
  };

  const logout = async () => {
    setIsLoggedIn(false);
    setCurrentUser(DEFAULT_USER);
    setFavorites([]);
    setOffers([]);
    setUnreadSendersCount(0);
    try {
      localStorage.removeItem("sefed_is_logged_in");
      localStorage.removeItem("sefed_current_user");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    showToast("You have been signed out.", "info");
  };

  const [offers, setOffers] = useState<CustomOffer[]>([]);

  const [deliveries, setDeliveries] = useState<ActiveDelivery[]>([]);

  // Sync favorites from SQLite when logged in
  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id || currentUser.id === "guest-user") return;
    fetch(`/api/favorites?userId=${encodeURIComponent(currentUser.id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.listingIds)) {
          setFavorites(data.listingIds);
        }
      })
      .catch(() => {});
  }, [isLoggedIn, currentUser?.id]);

  // Hydrate language, cart, and verified server session on mount
  useEffect(() => {
    let active = true;
    async function initAuthAndPrefs() {
      let storedLang: Language | null = null;
      try {
        storedLang = (localStorage.getItem("sefed_language") || localStorage.getItem("sebez_language")) as Language | null;
        if (storedLang && (storedLang === "en" || storedLang === "am" || storedLang === "om")) {
          setLanguageState(storedLang);
        }
        const storedCart = localStorage.getItem("sefed_cart");
        if (storedCart) {
          setCart(JSON.parse(storedCart));
        }
      } catch {}

      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;

        if (data.success && data.authenticated && data.user) {
          const verifiedUser: ActiveUser = {
            ...data.user,
            walletBalance: 0,
            avatarUrl: data.user.avatarUrl?.includes("images.unsplash.com")
              ? ""
              : data.user.avatarUrl || "",
          };
          setCurrentUser(verifiedUser);
          setIsLoggedIn(true);
          if (verifiedUser.preferredLanguage && !storedLang) {
            setLanguageState(verifiedUser.preferredLanguage);
          }
          try {
            localStorage.setItem("sefed_current_user", JSON.stringify(verifiedUser));
            localStorage.setItem("sefed_is_logged_in", "true");
          } catch {}
        } else {
          setIsLoggedIn(false);
          setCurrentUser(DEFAULT_USER);
          try {
            localStorage.removeItem("sefed_is_logged_in");
            localStorage.removeItem("sefed_current_user");
            const storedFavs = localStorage.getItem("sefed_favorites");
            if (storedFavs) setFavorites(JSON.parse(storedFavs));
          } catch {}
        }
      } catch {
        // Keep guest state if server unreachable
      } finally {
        if (active) setIsAuthReady(true);
      }
    }

    initAuthAndPrefs();
    return () => {
      active = false;
    };
  }, []);

  const switchUserById = (userId: string) => {
    const found = PRESET_USERS.find((u) => u.id === userId);
    if (found) {
      setCurrentUser(found);
      if (found.preferredLanguage) {
        setLanguage(found.preferredLanguage);
      }
      try {
        localStorage.setItem("sefed_current_user", JSON.stringify(found));
      } catch {
        // ignore
      }
    }
  };

  const handleSetCurrentUser = (user: ActiveUser) => {
    setCurrentUser(user);
    try {
      localStorage.setItem("sefed_current_user", JSON.stringify(user));
    } catch {
      // ignore
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        const storageKey = isLoggedIn && currentUser?.id ? `sefed_favorites_${currentUser.id}` : "sefed_favorites";
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (isLoggedIn && currentUser?.id && currentUser.id !== "guest-user") {
      fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id, listingId: id }),
      }).catch(() => {});
    }
  };

  const isFavorite = (id: string) => favorites.includes(id);

  const addOffer = (listingId: string, offeredPrice: number, message: string) => {
    const listing = listings.find((l) => l.id === listingId);
    const newOffer: CustomOffer = {
      id: `off-${Date.now()}`,
      listingId,
      listingTitle: listing?.title || "Product Listing",
      listingPrice: listing?.price || offeredPrice,
      offeredPrice,
      sellerName: listing?.seller.name || "Seller",
      sellerPhone: listing?.seller.phone || "+251911000000",
      message,
      status: "PENDING",
      date: "Just now",
    };
    setOffers((prev) => [newOffer, ...prev]);
  };

  const addDelivery = (d: Omit<ActiveDelivery, "id" | "trackingCode" | "merchantReleaseOtp" | "customerDeliveryOtp" | "status">) => {
    const genOtp = () => Math.floor(1000 + Math.random() * 9000).toString();
    const newDel: ActiveDelivery = {
      ...d,
      id: `del-${Date.now()}`,
      trackingCode: `ADM-RUN-${Math.floor(100 + Math.random() * 900)}-${Math.floor(100 + Math.random() * 900)}`,
      merchantReleaseOtp: genOtp(),
      customerDeliveryOtp: genOtp(),
      status: "DISPATCHED",
    };
    setDeliveries((prev) => [newDel, ...prev]);
    return newDel;
  };

  const updateUserProfile = async (updates: Partial<ActiveUser>) => {
    let nextUser: ActiveUser | null = null;
    setCurrentUser((prev) => {
      const updated = { ...prev, ...updates };
      nextUser = updated;
      try {
        localStorage.setItem("sefed_current_user", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      if (currentUser?.id || currentUser?.phone || currentUser?.email) {
        await fetch("/api/user/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: currentUser.id,
            phone: currentUser.phone,
            email: currentUser.email,
            ...updates,
          }),
        });
      }
    } catch {}

    showToast("Profile details updated successfully!", "success");
  };

  const submitSellerVerification = async (doc: Omit<SellerVerificationDoc, "submittedAt" | "status">) => {
    const verificationDoc: SellerVerificationDoc = {
      ...doc,
      submittedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      status: "PENDING",
    };

    try {
      const res = await fetch("/api/user/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doc),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Could not submit verification documents.", "error");
        return;
      }

      setCurrentUser((prev) => {
        const updated: ActiveUser = {
          ...prev,
          ...(data.user || {}),
          verificationStatus: "PENDING",
          verificationDoc,
        };
        try {
          localStorage.setItem("sefed_current_user", JSON.stringify(updated));
        } catch {}
        return updated;
      });
      showToast("✓ Verification submitted! An administrator will review your documents shortly.", "success");
    } catch {
      showToast("Network error submitting verification.", "error");
    }
  };

  const t = (key: string): string => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  };

  return (
    <MarketplaceContext.Provider
      value={{
        language,
        setLanguage,
        t,
        currentUser,
        setCurrentUser: handleSetCurrentUser,
        isLoggedIn,
        isAuthReady,
        login,
        logout,
        switchUserById,
        favorites,
        toggleFavorite,
        isFavorite,
        listings,
        addListing,
        updateListing,
        deleteListing,
        toggleListingStatus,
        refreshListings,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartTotal,
        cartCount,
        offers,
        addOffer,
        deliveries,
        addDelivery,
        selectedKebele,
        setSelectedKebele,
        updateUserProfile,
        submitSellerVerification,
        unreadSendersCount,
        refreshUnreadCount,
        toast,
        showToast,
      }}
    >
      {children}

      {/* Floating Animated Toast Container */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 pointer-events-none">
          <div
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 max-w-sm text-xs font-bold ${
              toast.type === "success"
                ? "bg-[#0e623a] text-white border-[#15803d]"
                : toast.type === "error"
                ? "bg-rose-700 text-white border-rose-500"
                : "bg-slate-900 text-white border-slate-700"
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return context;
}
