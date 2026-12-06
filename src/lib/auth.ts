import crypto from "crypto";

/**
 * Normalize an Ethiopian phone number to E.164 (+2519... or +2517...).
 */
export function normalizeEthiopianPhone(input?: string | null): string {
  if (!input) return "";
  const digits = input.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("251")) return `+${digits}`;
  if (digits.startsWith("0")) return `+251${digits.slice(1)}`;
  if (digits.length === 9 && (digits.startsWith("9") || digits.startsWith("7"))) {
    return `+251${digits}`;
  }
  return input.startsWith("+") ? input.replace(/\s+/g, "") : `+${digits}`;
}

/**
 * Hash a password with a per-user 16-byte random salt using Node's scrypt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Identify legacy placeholder hashes from early seed records so they can
 * upgrade seamlessly on next successful sign-in without locking out users.
 */
export function isLegacyPlaceholderHash(storedHash?: string | null): boolean {
  if (!storedHash) return true;
  return (
    storedHash === "secure_hash" ||
    storedHash === "hash_placeholder" ||
    !storedHash.includes(":")
  );
}

/**
 * Constant-time password verification against a stored `salt:hash` string.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

/**
 * Strip sensitive fields before returning a User record to clients.
 */
export function sanitizeUser(user: any) {
  return {
    id: user.id,
    name: user.name,
    email: user.email || undefined,
    phone: user.phone,
    role: user.role,
    city: user.city,
    kebele: user.kebele || undefined,
    landmark: user.landmark || undefined,
    avatarUrl: user.avatarUrl || "",
    businessName: user.businessName || undefined,
    bio: user.bio || undefined,
    preferredLanguage: user.preferredLanguage || "en",
    verificationStatus: user.verificationStatus || "UNVERIFIED",
    sellerTier:
      user.role === "ADMIN"
        ? "Official Merchant"
        : user.verificationStatus === "VERIFIED"
        ? "Verified Seller"
        : "Individual Trader",
    kycRejectionReason: user.kycRejectionReason || undefined,
    isSuspended: Boolean(user.isSuspended),
    rating: user.rating ?? 5.0,
    completedTrades: user.completedTrades ?? 0,
    walletBalance: 0,
    memberSince: user.createdAt
      ? new Date(user.createdAt).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        })
      : "2026",
  };
}
