const KEY = "timepieces-wishlist";

export function readWishlist(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? [...new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0))] : [];
  } catch { return []; }
}

export function toggleWishlist(productId: number): number[] {
  if (typeof window === "undefined") return [];
  const current = readWishlist();
  const next = current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("store-wishlist-updated"));
  return next;
}

export function clearWishlist(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("store-wishlist-updated"));
}
