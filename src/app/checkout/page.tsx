"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CartEntry, readCart, writeCart } from "@/lib/cart";
import { apiUrl } from "@/lib/api";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { whatsappLink } from "@/lib/whatsapp";
import "./checkout.css";

const defaultCurrency = process.env.NEXT_PUBLIC_CURRENCY || "PKR";
const citiesByRegion: Record<string, string[]> = {
  Punjab: [
    "Ahmadpur East", "Arifwala", "Attock", "Bahawalnagar", "Bahawalpur", "Bhakkar", "Bhalwal", "Burewala",
    "Chakwal", "Chichawatni", "Chiniot", "Chishtian", "Daska", "Dera Ghazi Khan", "Dipalpur", "Faisalabad",
    "Fateh Jang", "Gojra", "Gujar Khan", "Gujranwala", "Gujrat", "Hafizabad", "Haroonabad", "Hasilpur",
    "Hassan Abdal", "Haveli Lakha", "Jampur", "Jaranwala", "Jhang", "Jhelum", "Kabirwala", "Kahror Pakka",
    "Kalar Kahar", "Kamalia", "Kamoke", "Kasur", "Khanewal", "Khanpur", "Kharian", "Khushab", "Kot Addu",
    "Kot Radha Kishan", "Lahore", "Lalamusa", "Layyah", "Liaquatpur", "Lodhran", "Mailsi", "Mandi Bahauddin",
    "Mian Channu", "Mianwali", "Multan", "Muridke", "Murree", "Muzaffargarh", "Nankana Sahib", "Narowal",
    "Okara", "Pakpattan", "Pasrur", "Pattoki", "Phalia", "Pind Dadan Khan", "Pindi Bhattian", "Rahim Yar Khan",
    "Rajanpur", "Rawalpindi", "Renala Khurd", "Sadiqabad", "Sahiwal", "Sambrial", "Samundri", "Sangla Hill",
    "Sargodha", "Shakargarh", "Sheikhupura", "Shorkot", "Shujabad", "Sialkot", "Sillanwali", "Sohawa",
    "Talagang", "Tandlianwala", "Taunsa", "Taxila", "Toba Tek Singh", "Uch Sharif", "Vehari", "Wah Cantt",
    "Wazirabad", "Yazman", "Zafarwal"
  ],
  Sindh: [
    "Badin", "Bhiria", "Chachro", "Dadu", "Daharki", "Digri", "Diplo", "Ghotki", "Hala", "Hyderabad",
    "Islamkot", "Jacobabad", "Jamshoro", "Kambar", "Kandhkot", "Karachi", "Kashmore", "Khairpur",
    "Kotri", "Kunri", "Larkana", "Matiari", "Mehar", "Mirpur Khas", "Mirpur Mathelo", "Mithi", "Moro",
    "Nagarparkar", "Naushahro Feroze", "Nawabshah", "Qazi Ahmad", "Ratodero", "Rohri", "Sakrand", "Sanghar",
    "Sehwan", "Shahdadkot", "Shahdadpur", "Shikarpur", "Sukkur", "Tando Adam", "Tando Allahyar",
    "Tando Muhammad Khan", "Thatta", "Ubauro", "Umerkot"
  ],
  "Khyber Pakhtunkhwa": [
    "Abbottabad", "Bannu", "Batkhela", "Battagram", "Buner", "Charsadda", "Chitral", "Dera Ismail Khan",
    "Dir", "Hangu", "Haripur", "Karak", "Kohat", "Kohistan", "Lakki Marwat", "Malakand", "Mansehra",
    "Mardan", "Mingora", "Nowshera", "Pabbi", "Peshawar", "Risalpur", "Shangla", "Swabi", "Swat",
    "Tank", "Timergara", "Topi", "Tordher"
  ],
  Balochistan: [
    "Barkhan", "Chaman", "Dalbandin", "Dera Allah Yar", "Dera Bugti", "Dera Murad Jamali", "Gwadar",
    "Harnai", "Hub", "Jaffarabad", "Kalat", "Kharan", "Khuzdar", "Kohlu", "Lasbela", "Loralai",
    "Mastung", "Nushki", "Ormara", "Panjgur", "Pasni", "Pishin", "Qila Abdullah", "Qila Saifullah",
    "Quetta", "Sibi", "Turbat", "Usta Muhammad", "Zhob", "Ziarat"
  ],
  "Islamabad Capital Territory": ["Islamabad"],
  "Azad Jammu and Kashmir": [
    "Athmuqam", "Bagh", "Barnala", "Bhimber", "Chakswari", "Dadyal", "Forward Kahuta", "Hattian Bala",
    "Kotli", "Mirpur", "Muzaffarabad", "Pallandri", "Rawalakot", "Samahni"
  ],
  "Gilgit-Baltistan": [
    "Astore", "Chilas", "Danyor", "Gahkuch", "Gilgit", "Hunza", "Khaplu", "Nagar", "Shigar", "Skardu"
  ],
};
type Product = { id: number; name: string; price: string; stock_quantity: number };
type PaymentAccount = { id: number; label: string; provider: string; payment_type: "advance" | "cod" | "online"; advance_percentage: string; account_title: string; account_name: string | null; account_number: string; instructions: string | null; whatsapp_number: string | null };
type OrderConfirmation = { order_number: string; subtotal: string; shipping: string; total: string; payment_type: "advance" | "cod" | "online"; advance_percentage: string; advance_amount: string; remaining_amount: string; currency: string; payment_account: PaymentAccount };

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [shippingFee, setShippingFee] = useState(0);
  const [provinceShippingFees, setProvinceShippingFees] = useState<Record<string, number>>({});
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
      fetch(apiUrl("site-settings"), { cache: "no-store" }).then((r) => r.json()),
    ]).then(([productResult, accountResult, settingsResult]) => { setProducts(productResult.data || []); setAccounts(accountResult.data || []); setShippingFee(Number(settingsResult.data?.shipping_fee || 0)); try { const parsed = JSON.parse(settingsResult.data?.province_shipping_fees || "{}"); if (parsed && typeof parsed === "object") { const clean: Record<string, number> = {}; for (const [k, v] of Object.entries(parsed)) { const n = Number(v); if (!Number.isNaN(n) && n >= 0) clean[k.trim().toLowerCase()] = n; } setProvinceShippingFees(clean); } } catch {} setCurrency(settingsResult.data?.currency || defaultCurrency); }).catch(() => setError("Checkout is temporarily unavailable. Please try again."));
  }, []);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const subtotal = cart.reduce((sum, item) => sum + Number(byId.get(item.product_id)?.price || 0) * item.quantity, 0);
  const provinceAliases: Record<string, string[]> = {
    "khyber pakhtunkhwa": ["khyber pakhtunkhwa", "kpk"],
    "azad jammu and kashmir": ["azad jammu and kashmir", "ajk", "azad kashmir"],
    "gilgit-baltistan": ["gilgit-baltistan", "gilgit baltistan", "gb"],
    "islamabad capital territory": ["islamabad capital territory", "islamabad", "ict"],
  };
  let effectiveShippingFee = 0;
  if (details.region) {
    const key = details.region.trim().toLowerCase();
    const candidates = provinceAliases[key] || [key];
    const matched = candidates.find((c) => c in provinceShippingFees);
    effectiveShippingFee = matched !== undefined ? provinceShippingFees[matched] : shippingFee;
  }
  const total = subtotal + effectiveShippingFee;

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
      const isCod = order.payment_type === "cod";
      const message = [
        isCod
          ? "Hello, I placed a Cash on Delivery order."
          : "Hello, I placed an order and am sending my payment screenshot.",
        `Order: ${order.order_number}`,
        `Name: ${details.name}`,
        `Phone: ${details.phone}`,
        `Email: ${details.email}`,
        `Delivery address: ${details.address}, ${details.city}, ${details.region}, ${details.country}${details.postal_code ? ` ${details.postal_code}` : ""}`,
        `Payment method: ${chosenAccount?.label || "Store method"}${isCod ? " (Cash on Delivery)" : ` (${Number(order.advance_percentage)}% Advance)`}`,
        `Order total: ${order.currency} ${Number(order.total).toLocaleString("en-PK")}`,
        ...(!isCod && Number(order.remaining_amount) > 0
          ? [
              `Advance due now: ${order.currency} ${Number(order.advance_amount).toLocaleString("en-PK")}`,
              `Payable on delivery: ${order.currency} ${Number(order.remaining_amount).toLocaleString("en-PK")}`,
            ]
          : []),
      ].join("\n");
      setWhatsApp(whatsappLink(chosenAccount?.whatsapp_number, message));
      writeCart([]); setCart([]);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  if (confirmed) return <main className="checkout-page"><StorefrontHeader activeNav="none" /><section className="order-success"><div className="success-mark">✓</div><p className="checkout-eyebrow">Order received</p><h1>Thank you, {details.name.split(" ")[0]}.</h1><p>Your order <strong>{confirmed.order_number}</strong> is confirmed{confirmed.payment_type === "cod" ? " for Cash on Delivery." : " and reserved while payment is verified."}</p>{confirmed.payment_type === "cod" ? <p>Please keep <strong>{confirmed.currency} {Number(confirmed.total).toLocaleString("en-PK")}</strong> ready at the time of delivery.</p> : <><p>Transfer <strong>{confirmed.currency} {Number(confirmed.advance_amount || confirmed.total).toLocaleString("en-PK")}</strong>{confirmed.payment_type === "advance" && Number(confirmed.advance_percentage) < 100 ? ` (${Number(confirmed.advance_percentage)}% advance)` : ""} to this account, then send the payment screenshot on WhatsApp.{Number(confirmed.remaining_amount) > 0 && <> Remaining <strong>{confirmed.currency} {Number(confirmed.remaining_amount).toLocaleString("en-PK")}</strong> will be payable on delivery.</>}</p><div className="transfer-details"><p>{confirmed.payment_account.label} · {confirmed.payment_account.provider}</p><strong>{confirmed.payment_account.account_title}{confirmed.payment_account.account_name ? ` (${confirmed.payment_account.account_name})` : ""}</strong><div><b>{confirmed.payment_account.account_number}</b><button type="button" onClick={() => navigator.clipboard?.writeText(confirmed.payment_account.account_number)}>Copy</button></div>{confirmed.payment_account.instructions && <small>{confirmed.payment_account.instructions}</small>}</div></>}{whatsApp ? <a className="checkout-primary whatsapp-button" href={whatsApp} target="_blank" rel="noreferrer">{confirmed.payment_type === "cod" ? "Confirm order on WhatsApp ↗" : "Send payment screenshot on WhatsApp ↗"}</a> : <p className="checkout-warning">WhatsApp is not configured for this method. Contact the store and include your order number.</p>}<a className="checkout-back" href="/cart">View your bag and order status</a><a className="checkout-back" href="/">Return to the store</a></section><StorefrontFooter /></main>;

  const selectedAccount = accounts.find((account) => account.id === Number(accountId));
  const selectedIsCod = selectedAccount?.payment_type === "cod";
  const selectedAdvancePct = selectedIsCod ? 0 : selectedAccount?.payment_type === "online" ? 100 : Number(selectedAccount?.advance_percentage ?? 100);
  const advanceDueNow = selectedIsCod ? 0 : Math.round(total * (selectedAdvancePct / 100));
  const remainingDue = Math.max(0, total - advanceDueNow);
  return <main className="checkout-page"><StorefrontHeader activeNav="none" /><div className="checkout-layout"><section><p className="checkout-eyebrow">Secure checkout</p><h1>Delivery & payment</h1><form className="checkout-form" onSubmit={placeOrder}><h2>Contact details</h2><div className="checkout-fields"><label className="span-two">Full name<input required autoComplete="name" maxLength={160} value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} /></label><label>Email address<input required type="email" autoComplete="email" maxLength={254} value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} /></label><label>Phone / WhatsApp<input required type="tel" autoComplete="tel" maxLength={40} value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} /></label></div><h2>Delivery address</h2><div className="checkout-fields"><label className="span-two">Street address<input required autoComplete="street-address" maxLength={180} value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} /></label><label>Province / region<select required autoComplete="address-level1" value={details.region} onChange={(e) => setDetails({ ...details, region: e.target.value, city: "" })}><option value="">Select province</option>{Object.keys(citiesByRegion).map((region) => <option key={region} value={region}>{region}</option>)}</select></label><label>City<input required type="text" list="checkout-city-list" autoComplete="address-level2" maxLength={120} placeholder={details.region ? "Search or type any city" : "Select province first or type city"} value={details.city} onChange={(e) => setDetails({ ...details, city: e.target.value })} /><datalist id="checkout-city-list">{(details.region ? (citiesByRegion[details.region] || []) : Object.values(citiesByRegion).flat()).map((city) => <option key={city} value={city} />)}</datalist></label><label>Postal code<input autoComplete="postal-code" maxLength={24} value={details.postal_code} onChange={(e) => setDetails({ ...details, postal_code: e.target.value })} /></label><label>Country<input autoComplete="country-name" maxLength={80} value={details.country} onChange={(e) => setDetails({ ...details, country: e.target.value })} /></label></div><h2>Payment method</h2><p className="checkout-copy">Choose Cash on Delivery, Advance, or Online payment below.</p>{accounts.length ? <div className="payment-methods">{accounts.map((account) => { const isCod = account.payment_type === "cod"; const isOnline = account.payment_type === "online"; const pct = Number(account.advance_percentage ?? 100); return <label className={`payment-card ${accountId === String(account.id) ? "selected" : ""}`} key={account.id}><input type="radio" name="payment" value={account.id} checked={accountId === String(account.id)} onChange={(e) => setAccountId(e.target.value)} /><span><strong>{account.label}</strong><small>{isCod ? "Cash on Delivery · Pay on delivery" : isOnline ? `Online Payment · ${account.provider} · ${account.account_title}${account.account_name ? ` (${account.account_name})` : ""}` : pct < 100 ? `Advance (${pct}%) · ${account.provider} · ${account.account_title}` : `Full Advance · ${account.provider} · ${account.account_title}`}</small>{!isCod && <small>{account.account_number}</small>}</span></label>; })}</div> : <div className="checkout-warning">The store has not added a payment method yet. Please contact the owner before placing an order.</div>}{selectedAccount?.instructions && <p className="checkout-copy">{selectedAccount.instructions}</p>}{error && <p className="checkout-error" role="alert">{error}</p>}<button className="checkout-primary" disabled={busy || !accounts.length}>{busy ? "Placing your order…" : `Place order · ${currency} ${total.toLocaleString("en-PK")}`}</button><p className="checkout-privacy">Your delivery details are used only to fulfill this order.</p></form></section><aside className="checkout-summary"><h2>Your order</h2>{cart.map((item) => <div className="summary-item" key={item.product_id}><span>{byId.get(item.product_id)?.name || "Unavailable product"} × {item.quantity}</span><strong>{currency} {(Number(byId.get(item.product_id)?.price || 0) * item.quantity).toLocaleString("en-PK")}</strong></div>)}<div className="summary-total"><span>Subtotal</span><strong>{currency} {subtotal.toLocaleString("en-PK")}</strong></div>{details.region && <div className="summary-total"><span>Delivery ({details.region})</span><strong>{effectiveShippingFee ? `${currency} ${effectiveShippingFee.toLocaleString("en-PK")}` : "Free"}</strong></div>}<div className="summary-total grand-total"><span>Total</span><strong>{currency} {total.toLocaleString("en-PK")}</strong></div>{selectedAccount && !selectedIsCod && selectedAdvancePct < 100 && <><div className="summary-total"><span>Advance due now ({selectedAdvancePct}%)</span><strong>{currency} {advanceDueNow.toLocaleString("en-PK")}</strong></div><div className="summary-total"><span>Payable on delivery</span><strong>{currency} {remainingDue.toLocaleString("en-PK")}</strong></div></>}</aside></div><StorefrontFooter /></main>;
}
