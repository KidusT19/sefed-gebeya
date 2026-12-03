"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CATEGORIES } from "@/data/mockData";
import { useMarketplace } from "@/context/MarketplaceContext";
import { ProductListing } from "@/types/marketplace";
import {
  Upload,
  Repeat,
  ArrowLeft,
  Trash2,
  Save,
  Lock,
  CheckCircle,
} from "lucide-react";

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const listingId = params?.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { currentUser, isLoggedIn, isAuthReady, updateListing, showToast } = useMarketplace();

  const [isLoading, setIsLoading] = useState(true);
  const [notAuthorized, setNotAuthorized] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("phones");
  const [subcategory, setSubcategory] = useState("");
  const [price, setPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [condition, setCondition] = useState<"Brand New" | "Like New" | "Excellent" | "Good" | "Fair">("Like New");
  const [city, setCity] = useState("Addis Ababa");
  const [kebele, setKebele] = useState("");
  const [landmark, setLandmark] = useState("");
  const [description, setDescription] = useState("");
  const [allowBarter, setAllowBarter] = useState(true);
  const [wishlist, setWishlist] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;
    if (!isLoggedIn) {
      router.replace(`/auth/login?redirect=/listings/${listingId}/edit`);
      return;
    }

    fetch(`/api/listings/${listingId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.listing) {
          setNotFound(true);
          return;
        }
        const item: ProductListing = data.listing;
        if (item.seller?.id !== currentUser.id) {
          setNotAuthorized(true);
          return;
        }
        setTitle(item.title);
        setCategory(item.categorySlug || "phones");
        setSubcategory(item.subcategory || "");
        setPrice(String(item.price));
        setIsNegotiable(item.isNegotiable);
        setCondition(item.condition);
        setCity(item.city || "Addis Ababa");
        setKebele(item.kebele || "");
        setLandmark(item.landmark || "");
        setDescription(item.description || "");
        setAllowBarter(item.allowBarter);
        setWishlist(item.wishlist || "");
        setImages(item.images || []);
      })
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [listingId, isAuthReady, isLoggedIn, currentUser?.id, router]);

  const selectedCategoryObj = CATEGORIES.find((c) => c.slug === category);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append("files", file));
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.urls?.length > 0) {
        setImages((prev) => [...prev, ...data.urls].slice(0, 5));
      }
    } catch {
      showToast("Failed to upload photo. Please try again.", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      showToast("Please keep at least 1 product photo.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          title,
          price: Number(price) || 0,
          isNegotiable,
          condition,
          category,
          subcategory: subcategory || selectedCategoryObj?.subcategories[0] || "General",
          city,
          kebele,
          landmark,
          description,
          allowBarter,
          wishlist: allowBarter ? wishlist : "",
          images,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.listing) {
        updateListing(data.listing);
        showToast("✓ Listing updated successfully!", "success");
        router.push("/dashboard?tab=ads");
      } else {
        showToast(data.error || "Could not update listing.", "error");
      }
    } catch {
      showToast("Network error while saving changes.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !isAuthReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#0f172a] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || notAuthorized) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-slate-900">
          {notAuthorized ? "Not Authorized to Edit" : "Listing Not Found"}
        </h2>
        <p className="text-xs text-slate-500">
          {notAuthorized
            ? "You can only edit listings published from your own account."
            : "This listing may have been removed."}
        </p>
        <Link
          href="/dashboard?tab=ads"
          className="inline-block px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-xs font-bold"
        >
          Back to My Posts
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-6 px-4 space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard?tab=ads"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-black bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Posts</span>
        </Link>
        <span className="text-xs font-bold text-slate-500">Edit Published Listing</span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Edit Your Product Listing</h1>
          <p className="text-xs text-slate-500 mt-1">
            Changes sync immediately to the live marketplace feed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 block">Product Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900"
              >
                <option value="Brand New">Brand New</option>
                <option value="Like New">Like New</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">Price (ETB)</label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono font-bold text-slate-900"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNegotiable}
                  onChange={(e) => setIsNegotiable(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0f172a]"
                />
                <span>Price is Negotiable</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900"
              >
                <option value="Addis Ababa">Addis Ababa</option>
                <option value="Adama">Adama</option>
                <option value="Hawassa">Hawassa</option>
                <option value="Bahir Dar">Bahir Dar</option>
                <option value="Dire Dawa">Dire Dawa</option>
                <option value="Mekelle">Mekelle</option>
                <option value="Jimma">Jimma</option>
                <option value="Gondar">Gondar</option>
                <option value="Bishoftu">Bishoftu</option>
                <option value="Dessie">Dessie</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">Kebele / Sub-City</label>
              <input
                type="text"
                required
                value={kebele}
                onChange={(e) => setKebele(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 block">Landmark</label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 block">Photos</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((imgUrl, idx) => (
                <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 group">
                  <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-[#0f172a] rounded-2xl aspect-square flex flex-col items-center justify-center p-3 cursor-pointer bg-slate-50"
                >
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] font-bold text-slate-700">
                    {isUploading ? "Uploading..." : "Add Photo"}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 block">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={allowBarter}
                onChange={(e) => setAllowBarter(e.target.checked)}
                className="w-4 h-4 rounded text-amber-600"
              />
              <Repeat className="w-4 h-4 text-amber-600" />
              <span>Open to Device Swap / Barter</span>
            </label>
            {allowBarter && (
              <input
                type="text"
                value={wishlist}
                onChange={(e) => setWishlist(e.target.value)}
                placeholder="What items would you swap for? (e.g., MacBook, Samsung S23...)"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              href="/dashboard?tab=ads"
              className="px-5 py-2.5 rounded-full border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-full bg-[#0f172a] hover:bg-slate-800 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-amber-400" />
              <span>{isSaving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
