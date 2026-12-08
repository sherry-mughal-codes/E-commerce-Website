"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CartEntry, readCart, writeCart } from "@/lib/cart";
import { apiUrl } from "@/lib/api";
import { StoreName } from "@/components/store-settings";
import "./cart.css";

const api = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
const defaultCurrency = process.env.NEXT_PUBLIC_CURRENCY || "PKR";
type Product = { id: number; name: string; slug: string; price: string; stock_quantity: number; image_url: string | null };
type CustomerOrder = { order_number: string; total: string; payment_status: string; order_status: string; courier_name: string | null; tracking_number: string | null; created_at: string; items: { product_name: string; quantity: number }[] };

export default function CartPage() {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [currency, setCurrency] = useState(defaultCurrency);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const refreshOrders = useCallback(async () => { const response = await fetch(apiUrl("auth/customer/orders"), { credentials: "include", cache: "no-store" }); const result = await response.json(); if (response.ok && result.data) setOrders(result.data); }, []);
  useEffect(() => {
    setCart(readCart());
    Promise.all([fetch(apiUrl("products")).then((r) => r.json()), fetch(apiUrl("site-settings")).then((r) => r.json())]).then(([result, settings]) => { setProducts(result.data || []); setCurrency(settings.data?.currency || defaultCurrency); }).catch(() => setProducts([])).finally(() => setLoading(false));
    fetch(apiUrl("auth/customer/session"), { credentials: "include" }).then((r) => r.json()).then((result) => { if (result.data) { setSignedIn(true); return refreshOrders(); } }).catch(() => {});
  }, [refreshOrders]);
  useEffect(() => { if (!signedIn) return; const timer = window.setInterval(() => { refreshOrders().catch(() => {}); }, 15000); return () => window.clearInterval(timer); }, [signedIn, refreshOrders]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const lines = cart.map((entry) => ({ entry, product: byId.get(entry.product_id) })).filter((line) => line.product);
  const total = lines.reduce((sum, line) => sum + Number(line.product!.price) * line.entry.quantity, 0);
  function update(productId: number, quantity: number) {
    const product = byId.get(productId);
    const capped = Math.max(0, Math.min(quantity, product?.stock_quantity || 0, 20));
    const updated = cart.map((item) => item.product_id === productId ? { ...item, quantity: capped } : item).filter((item) => item.quantity > 0);
    setCart(updated); writeCart(updated);
  }
  return <main className="cart-page"><header className="checkout-header"><a href="/" className="checkout-brand">◈ <StoreName /></a><a href="/" className="checkout-back">Continue shopping</a></header><div className="cart-wrap"><p className="checkout-eyebrow">Your selection</p><h1>Shopping bag</h1>{loading ? <p className="cart-empty">Loading your bag…</p> : !lines.length ? <div className="cart-empty"><p>Your bag is waiting for the right timepiece.</p><a className="store-button" href="/#collection">Explore the collection →</a></div> : <div className="cart-layout"><div className="cart-lines">{lines.map(({ entry, product }) => <article className="cart-line" key={entry.product_id}><a href={`/products/${product!.slug}`} className="cart-photo">{product!.image_url ? <img src={product!.image_url} alt={product!.name} /> : <span>◈</span>}</a><div className="cart-description"><p>Timepiece</p><h2>{product!.name}</h2><strong>{currency} {Number(product!.price).toLocaleString("en-PK")}</strong><div className="quantity-control"><button aria-label="Remove one" onClick={() => update(entry.product_id, entry.quantity - 1)}>−</button><span>{entry.quantity}</span><button aria-label="Add one" onClick={() => update(entry.product_id, entry.quantity + 1)}>+</button></div>{entry.quantity > product!.stock_quantity && <small>Only {product!.stock_quantity} available</small>}</div><button className="remove-item" onClick={() => update(entry.product_id, 0)}>Remove</button></article>)}</div><aside className="cart-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{currency} {total.toLocaleString("en-PK")}</strong></div><p>Delivery details and any shipping costs will be confirmed when you place your order.</p><a className="store-button" href="/checkout">Continue to checkout <span>→</span></a></aside></div>}{signedIn && <section className="cart-order-history"><p className="checkout-eyebrow">ORDER TRACKING</p><h2>Your orders</h2>{orders.length ? orders.map((order) => <article className="cart-order-card" key={order.order_number}><div className="cart-order-heading"><strong>{order.order_number}</strong><span>{order.order_status === "processing" ? "In progress" : order.order_status === "shipped" ? "Dispatch" : order.order_status === "delivered" ? "Completed" : order.order_status.charAt(0).toUpperCase() + order.order_status.slice(1)}</span></div><p>{order.payment_status === "confirmed" ? "Payment verified" : order.payment_status.replaceAll("_", " ")} · {currency} {Number(order.total).toLocaleString("en-PK")}</p><small>{order.items.map((item) => `${item.product_name} × ${item.quantity}`).join(" · ")}</small>{order.tracking_number && <small>{order.courier_name}: {order.tracking_number}</small>}</article>) : <div className="account-empty"><p>Orders you place while signed in will appear here with their latest status.</p><a href="/#collection">Browse watches →</a></div>}</section>}</div></main>;
}
