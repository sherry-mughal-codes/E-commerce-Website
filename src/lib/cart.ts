export type CartEntry = { product_id: number; quantity: number };
const KEY = "timepieces-cart";

export function readCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value.filter((item) => Number.isInteger(item.product_id) && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch { return []; }
}

export function writeCart(items: CartEntry[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("store-cart-updated"));
}

export function addToCart(productId: number, quantity = 1): CartEntry[] {
  const items = readCart();
  const existing = items.find((item) => item.product_id === productId);
  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else items.push({ product_id: productId, quantity: Math.min(20, quantity) });
  writeCart(items);
  return items;
}
