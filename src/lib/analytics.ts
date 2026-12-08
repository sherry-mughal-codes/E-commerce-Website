declare global {
  interface Window {
    gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
  }
}

export function trackAddToCart(product: { id: number; name: string; price: string | number }, currency: string): void {
  if (typeof window === "undefined" || !window.gtag) return;
  const price = Number(product.price);
  window.gtag("event", "add_to_cart", { currency, value: price, items: [{ item_id: String(product.id), item_name: product.name, price, quantity: 1 }] });
}
