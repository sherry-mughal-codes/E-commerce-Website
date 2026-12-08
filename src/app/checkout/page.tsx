"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CartEntry, readCart, writeCart } from "@/lib/cart";
import { apiUrl } from "@/lib/api";
import { StoreName } from "@/components/store-settings";
import { whatsappLink } from "@/lib/whatsapp";
import "./checkout.css";

const defaultCurrency = process.env.NEXT_PUBLIC_CURRENCY || "PKR";
const citiesByRegion: Record<string, string[]> = {
  Punjab: ["Bahawalpur", "Dera Ghazi Khan", "Faisalabad", "Gujranwala", "Gujrat", "Jhang", "Lahore", "Multan", "Okara", "Rahim Yar Khan", "Rawalpindi", "Sahiwal", "Sargodha", "Sheikhupura", "Sialkot"],
  Sindh: ["Badin", "Hyderabad", "Jacobabad", "Karachi", "Khairpur", "Larkana", "Mirpur Khas", "Nawabshah", "Sukkur", "Thatta"],
  "Khyber Pakhtunkhwa": ["Abbottabad", "Bannu", "Dera Ismail Khan", "Kohat", "Mardan", "Mingora", "Peshawar", "Swat"],
  Balochistan: ["Gwadar", "Khuzdar", "Quetta", "Sibi", "Turbat"],
  "Islamabad Capital Territory": ["Islamabad"],
  "Azad Jammu and Kashmir": ["Bagh", "Kotli", "Mirpur", "Muzaffarabad"],
  "Gilgit-Baltistan": ["Gilgit", "Skardu"],
};
type Product = { id: number; name: string; price: string; stock_quantity: number };
type PaymentAccount = { id: number; label: string; provider: string; account_title: string; account_number: string; instructions: string | null; whatsapp_number: string | null };
type OrderConfirmation = { order_number: string; subtotal: string; shipping: string; total: string; currency: string; payment_account: PaymentAccount };

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [shippingFee, setShippingFee] = useState(0);
  const [currency, setCurrency] = useState(defaultCurrency);
  const [accountId, setAccountId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<OrderConfirmation | null>(null);
  const [whatsApp, setWhatsApp] = useState("");
  const [details, setDetails] = useState({ name: "", email: "", phone: "", address: "", city: "", region: "", postal_code: "", country: "Pakistan" });

  useEffect(() => {
    setCart(readCart());
    Promise.all([
      fetch(apiUrl("products")).then((r) => r.json()),
      fetch(apiUrl("payment-accounts")).then((r) => r.json()),
      fetch(apiUrl("site-settings")).then((r) => r.json()),
    ]).then(([productResult, accountResult, settingsResult]) => { setProducts(productResult.data || []); setAccounts(accountResult.data || []); setShippingFee(Number(settingsResult.data?.shipping_fee || 0)); setCurrency(settingsResult.data?.currency || defaultCurrency); }).catch(() => setError("Checkout is temporarily unavailable. Please try again."));
  }, []);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const subtotal = cart.reduce((sum, item) => sum + Number(byId.get(item.product_id)?.price || 0) * item.quantity, 0);
  const total = subtotal + shippingFee;

  useEffect(() => {
    if (!cart.length || !products.length || !window.gtag) return;
    window.gtag("event", "begin_checkout", { currency, value: total, items: cart.map((item) => { const product = byId.get(item.product_id); return { item_id: String(item.product_id), item_name: product?.name || "Unavailable product", price: Number(product?.price || 0), quantity: item.quantity }; }) });
  }, [cart, products.length, currency, total]);

  async function placeOrder(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!cart.length) throw new Error("Your bag is empty.");
      if (!accountId) throw new Error("Choose a payment account to continue.");
      const response = await fetch(apiUrl("orders"), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer_name: details.name, customer_email: details.email, customer_phone: details.phone, payment_account_id: Number(accountId), shipping_address: { address: details.address, city: details.city, region: details.region, postal_code: details.postal_code, country: details.country }, items: cart.map((item) => ({ product_id: item.product_id, quantity: item.quantity })) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Order could not be placed.");
      const order = result.data as OrderConfirmation;
      setConfirmed(order);
      const chosenAccount = accounts.find((account) => account.id === Number(accountId));
      const message = [
        "Hello, I placed an order with H.A Store and am sending my payment screenshot.",
        `Order: ${order.order_number}`,
        `Name: ${details.name}`,
        `Phone: ${details.phone}`,
        `Email: ${details.email}`,
        `Delivery address: ${details.address}, ${details.city}, ${details.region}, ${details.country}${details.postal_code ? ` ${details.postal_code}` : ""}`,
        `Payment account: ${chosenAccount?.label || "Store account"} (${chosenAccount?.account_number || ""})`,
        `Total: ${order.currency} ${Number(order.total).toLocaleString("en-PK")}`,
      ].join("\n");
      setWhatsApp(whatsappLink(chosenAccount?.whatsapp_number, message));
      writeCart([]); setCart([]);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  if (confirmed) return <main className="checkout-page"><header className="checkout-header"><a href="/" className="checkout-brand">◈ <StoreName /></a></header><section className="order-success"><div className="success-mark">✓</div><p className="checkout-eyebrow">Order received</p><h1>Thank you, {details.name.split(" ")[0]}.</h1><p>Your order <strong>{confirmed.order_number}</strong> is reserved while payment is verified.</p><p>Transfer <strong>{confirmed.currency} {Number(confirmed.total).toLocaleString("en-PK")}</strong> to this account, then send the payment screenshot on WhatsApp.</p><div className="transfer-details"><p>{confirmed.payment_account.label} · {confirmed.payment_account.provider}</p><strong>{confirmed.payment_account.account_title}</strong><div><b>{confirmed.payment_account.account_number}</b><button type="button" onClick={() => navigator.clipboard?.writeText(confirmed.payment_account.account_number)}>Copy</button></div>{confirmed.payment_account.instructions && <small>{confirmed.payment_account.instructions}</small>}</div>{whatsApp ? <a className="checkout-primary whatsapp-button" href={whatsApp} target="_blank" rel="noreferrer">Send payment screenshot on WhatsApp ↗</a> : <p className="checkout-warning">WhatsApp is not configured for this account. Contact the store and include your order number.</p>}<a className="checkout-back" href="/cart">View your bag and order status</a><a className="checkout-back" href="/">Return to the store</a></section></main>;

  const selectedAccount = accounts.find((account) => account.id === Number(accountId));
  return <main className="checkout-page"><header className="checkout-header"><a href="/" className="checkout-brand">◈ <StoreName /></a><a href="/cart" className="checkout-back">← Back to bag</a></header><div className="checkout-layout"><section><p className="checkout-eyebrow">Secure checkout</p><h1>Delivery & payment</h1><form className="checkout-form" onSubmit={placeOrder}><h2>Contact details</h2><div className="checkout-fields"><label className="span-two">Full name<input required autoComplete="name" maxLength={160} value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} /></label><label>Email address<input required type="email" autoComplete="email" maxLength={254} value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} /></label><label>Phone / WhatsApp<input required type="tel" autoComplete="tel" maxLength={40} value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} /></label></div><h2>Delivery address</h2><div className="checkout-fields"><label className="span-two">Street address<input required autoComplete="street-address" maxLength={180} value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} /></label><label>Province / region<select required autoComplete="address-level1" value={details.region} onChange={(e) => setDetails({ ...details, region: e.target.value, city: "" })}><option value="">Select province</option>{Object.keys(citiesByRegion).map((region) => <option key={region} value={region}>{region}</option>)}</select></label><label>City<select required autoComplete="address-level2" disabled={!details.region} value={details.city} onChange={(e) => setDetails({ ...details, city: e.target.value })}><option value="">{details.region ? "Select city" : "Select province first"}</option>{(citiesByRegion[details.region] || []).map((city) => <option key={city} value={city}>{city}</option>)}</select></label><label>Postal code<input autoComplete="postal-code" maxLength={24} value={details.postal_code} onChange={(e) => setDetails({ ...details, postal_code: e.target.value })} /></label><label>Country<input autoComplete="country-name" maxLength={80} value={details.country} onChange={(e) => setDetails({ ...details, country: e.target.value })} /></label></div><h2>Manual bank or wallet transfer</h2><p className="checkout-copy">Select a store account, make the transfer, and send a screenshot on WhatsApp after placing your order.</p>{accounts.length ? <div className="payment-methods">{accounts.map((account) => <label className={`payment-card ${accountId === String(account.id) ? "selected" : ""}`} key={account.id}><input type="radio" name="payment" value={account.id} checked={accountId === String(account.id)} onChange={(e) => setAccountId(e.target.value)} /><span><strong>{account.label}</strong><small>{account.provider} · {account.account_title}</small><small>{account.account_number}</small></span></label>)}</div> : <div className="checkout-warning">The store has not added a payment account yet. Please contact the owner before placing an order.</div>}{selectedAccount?.instructions && <p className="checkout-copy">{selectedAccount.instructions}</p>}{error && <p className="checkout-error" role="alert">{error}</p>}<button className="checkout-primary" disabled={busy || !accounts.length}>{busy ? "Placing your order…" : `Place order · ${currency} ${total.toLocaleString("en-PK")}`}</button><p className="checkout-privacy">Your delivery details are used only to fulfill this order.</p></form></section><aside className="checkout-summary"><h2>Your order</h2>{cart.map((item) => <div className="summary-item" key={item.product_id}><span>{byId.get(item.product_id)?.name || "Unavailable product"} × {item.quantity}</span><strong>{currency} {(Number(byId.get(item.product_id)?.price || 0) * item.quantity).toLocaleString("en-PK")}</strong></div>)}<div className="summary-total"><span>Subtotal</span><strong>{currency} {subtotal.toLocaleString("en-PK")}</strong></div><div className="summary-total"><span>Delivery</span><strong>{shippingFee ? `${currency} ${shippingFee.toLocaleString("en-PK")}` : "Free"}</strong></div><div className="summary-total grand-total"><span>Total</span><strong>{currency} {total.toLocaleString("en-PK")}</strong></div></aside></div></main>;
}
