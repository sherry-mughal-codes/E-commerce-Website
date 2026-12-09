"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { clearWishlist } from "@/lib/wishlist";
import "../account.css";

type Customer = { name: string; email: string; csrf_token: string };
type Admin = { username: string; email: string; csrf_token: string };
type Order = { order_number: string; total: string; payment_status: string; order_status: string; courier_name: string | null; tracking_number: string | null; created_at: string; items: { product_name: string; quantity: number; unit_price: string }[] };

export default function AccountPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    fetch(apiUrl("auth/customer/session"), { credentials: "include" }).then((r) => r.json()).then((result) => {
      if (result.data) { setCustomer(result.data); setName(result.data.name); setEmail(result.data.email); return fetch(apiUrl("auth/customer/orders"), { credentials: "include" }); }
    }).then((r) => r?.json()).then((result) => { if (result?.data) setOrders(result.data); }).catch(() => {});
    fetch(apiUrl("admin/auth/session"), { credentials: "include" }).then((r) => r.json()).then((result) => { if (result.data) setAdmin(result.data); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!customer) return;
    const refreshOrders = () => fetch(apiUrl("auth/customer/orders"), { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((result) => { if (result.data) setOrders(result.data); }).catch(() => {});
    const timer = window.setInterval(refreshOrders, 15000);
    return () => window.clearInterval(timer);
  }, [customer]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const cleanEmail = email.trim();
      const isGmail = /^[^\s@]+@gmail\.com$/i.test(cleanEmail);
      if (mode === "register" && !isGmail) throw new Error("Please use a valid @gmail.com address to create your account.");
      if (mode === "login" && cleanEmail.includes("@") && !isGmail) throw new Error("Use your @gmail.com address, or enter your owner username.");
      const action = mode === "login" ? "auth/customer/login" : "auth/customer/register";
      const response = await fetch(apiUrl(action), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email: cleanEmail, password }) });
      const result = await response.json();
      if (!response.ok && mode === "login") {
        const ownerResponse = await fetch(apiUrl("admin/auth/login"), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: cleanEmail, password }) });
        const owner = await ownerResponse.json();
        if (ownerResponse.ok) { setAdmin(owner.data); setPassword(""); window.location.href = "/"; return; }
        throw new Error(owner.error || result.error || "Check your email or password, then try again.");
      }
      if (!response.ok) throw new Error(result.error || "Please try again.");
      setCustomer(result.data); setAdmin(null); setPassword("");
      if (mode === "login") { const next = new URLSearchParams(window.location.search).get("next"); if (next?.startsWith("/") && !next.startsWith("//")) { window.location.assign(next); return; } }
      const orderResponse = await fetch(apiUrl("auth/customer/orders"), { credentials: "include" });
      const orderResult = await orderResponse.json(); setOrders(orderResult.data || []);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function signOut() {
    if (admin) {
      await fetch(apiUrl("admin/auth/session"), { method: "DELETE", credentials: "include", headers: { "X-CSRF-Token": admin.csrf_token } });
      setAdmin(null);
    } else {
      await fetch(apiUrl("auth/customer/session"), { method: "DELETE", credentials: "include", headers: { "X-CSRF-Token": customer?.csrf_token || "" } });
      setCustomer(null); setOrders([]); setMode("login"); clearWishlist();
    }
  }

  if (admin) return <main className="account-page"><StorefrontHeader activeNav="none" /><section className="account-card account-profile"><p className="account-eyebrow">Owner account</p><h1>Welcome, {admin.username}</h1><p>You’re signed in as the store owner.</p><a className="checkout-primary account-admin-link" href="/admin">Open store management</a><button className="account-switch" onClick={signOut}>Sign out</button></section><StorefrontFooter /></main>;
  if (customer) return <main className="account-page"><StorefrontHeader activeNav="none" /><section className="account-card account-profile"><p className="account-eyebrow">Your account</p><h1>Welcome, {customer.name}</h1><p>{customer.email}</p><button className="account-logout" onClick={signOut}>Sign out</button><h2>Your orders</h2>{orders.length ? orders.map((order) => <article className="customer-order" key={order.order_number}><div><strong>{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString()}</small></div><div><span>{order.order_status === "processing" ? "In progress" : order.order_status === "shipped" ? "Dispatch" : order.order_status === "delivered" ? "Completed" : order.order_status.charAt(0).toUpperCase() + order.order_status.slice(1)} · {order.payment_status === "confirmed" ? "Payment verified" : order.payment_status.replaceAll("_", " ")}</span><strong>{order.total}</strong></div>{order.items.map((item) => <small key={`${order.order_number}-${item.product_name}`}>{item.product_name} × {item.quantity}</small>)}{order.tracking_number && <small>{order.courier_name}: {order.tracking_number}</small>}</article>) : <div className="account-empty"><p>Your orders will appear here when you check out while signed in.</p><a href="/#collection">Browse watches →</a></div>}</section><StorefrontFooter /></main>;

  return <main className="account-page"><StorefrontHeader activeNav="none" /><section className="account-card"><p className="account-eyebrow">Your time, your way</p><h1>{mode === "login" ? "Sign in" : "Create an account"}</h1><p>{mode === "login" ? "Sign in to see your orders and make checkout simpler. Owner accounts are recognized automatically." : "Create an account to keep track of your orders."}</p>{error && <div className="account-error" role="alert">{error}</div>}<form className="account-form" onSubmit={submit}>{mode === "register" && <label>Full name<input required maxLength={160} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}<label>{mode === "login" ? "Email address or owner username" : "Gmail address"}<input required type={mode === "register" ? "email" : "text"} pattern={mode === "register" ? ".+@gmail\\.com" : undefined} title={mode === "register" ? "Use an @gmail.com address" : undefined} placeholder={mode === "register" ? "you@gmail.com" : "you@gmail.com or owner username"} autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Password<span className="password-field"><input required type={showPassword ? "text" : "password"} minLength={mode === "register" ? 8 : undefined} maxLength={128} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>👁</button></span></label>{mode === "login" && <a className="forgot-link" href="/account/forgot-password">Forgot your password?</a>}<button className="checkout-primary" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button></form><button className="account-switch" onClick={() => { setError(""); setMode(mode === "login" ? "register" : "login"); }}>{mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}</button><a className="checkout-back account-return" href="/">← Return to the store</a></section><StorefrontFooter /></main>;
}
