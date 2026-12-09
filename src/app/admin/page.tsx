"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { apiUrl } from "@/lib/api";
import { StoreLogo, StoreName } from "@/components/store-settings";
import { whatsappLink } from "@/lib/whatsapp";
import "./admin.css";

type Session = { username: string; email: string; csrf_token: string };
type Category = { id: number; name: string; slug: string; image_url: string | null; is_active: number; product_count: number };
type SpecItem = { label: string; value: string };
type Product = { id: number; name: string; brand: string | null; slug: string; sku: string | null; description: string | null; price: string; compare_at_price: string | null; stock_quantity: number; reserved_quantity: number; image_url: string | null; gallery_images?: string[]; specifications?: SpecItem[]; is_active: number; category_id: number; category_name: string };
type PaymentAccount = { id: number; label: string; provider: string; payment_type: "advance" | "cod" | "online"; advance_percentage: string; account_title: string; account_name: string | null; account_number: string; instructions: string | null; whatsapp_number: string | null; is_active: number };
type StoreOrder = { id: number; order_number: string; customer_name: string; customer_email: string | null; customer_phone: string; shipping_address: string; subtotal: string; total: string; payment_status: string; order_status: string; courier_name: string | null; tracking_number: string | null; created_at: string; items: { product_name: string; quantity: number; unit_price: string }[] };
type OrdersMeta = { page: number; per_page: number; total: number; total_pages: number };
type StoreBanner = { id: number; eyebrow: string | null; title: string; body: string | null; image_url: string | null; button_label: string | null; button_url: string | null; sort_order: number; is_active: number };
type ProductForm = { id: number | null; name: string; brand: string; slug: string; sku: string; description: string; category_id: string; price: string; compare_at_price: string; stock_quantity: string; image_url: string; gallery_images: string[]; specifications: SpecItem[]; is_active: boolean };
const emptyProduct: ProductForm = { id: null, name: "", brand: "", slug: "", sku: "", description: "", category_id: "", price: "", compare_at_price: "", stock_quantity: "0", image_url: "", gallery_images: [], specifications: [], is_active: true };
const emptyPayment = { id: 0, label: "", provider: "", payment_type: "advance" as "advance" | "cod" | "online", advance_percentage: "100", account_title: "", account_name: "", account_number: "", instructions: "", whatsapp_number: "", is_active: true };
type AdminSectionKey = "settings" | "banners" | "categories" | "productForm" | "inventory" | "pages" | "social" | "payments" | "orders" | "profile";
function addressText(value: string): string { try { return Object.values(JSON.parse(value) as Record<string, string>).filter(Boolean).join(", "); } catch { return value; } }
function customerWhatsApp(order: StoreOrder, storeName: string): string {
  const message = [
    `Hello ${order.customer_name}, this is ${storeName} regarding your order.`,
    `Order: ${order.order_number}`,
    `Customer phone: ${order.customer_phone}`,
    ...(order.customer_email ? [`Customer email: ${order.customer_email}`] : []),
    `Items: ${order.items.map((item) => `${item.product_name} × ${item.quantity}`).join(", ")}`,
    `Total: ${order.total}`,
    `Payment status: ${order.payment_status.replaceAll("_", " ")}`,
    `Delivery status: ${order.order_status}`,
    `Delivery address: ${addressText(order.shipping_address)}`,
    "Please reply if you need help.",
  ].join("\n");
  return whatsappLink(order.customer_phone, message);
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [ordersMeta, setOrdersMeta] = useState<OrdersMeta>({ page: 1, per_page: 25, total: 0, total_pages: 1 });
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersSearch, setOrdersSearch] = useState("");
  const [orderPaymentFilter, setOrderPaymentFilter] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPerPage, setOrdersPerPage] = useState(25);
  const ordersLoadedRef = useRef(false);
  const [banners, setBanners] = useState<StoreBanner[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [categoryImageUrl, setCategoryImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [paymentForm, setPaymentForm] = useState(emptyPayment);
  const [galleryUrlDraft, setGalleryUrlDraft] = useState("");
  const [orderDrafts, setOrderDrafts] = useState<Record<number, { payment_status: string; order_status: string; courier_name: string; tracking_number: string }>>({});
  const [siteSettings, setSiteSettings] = useState({ store_name: "Timepieces", store_logo_url: "", currency: "PKR", shipping_fee: "0.00", province_shipping_fees: "{}", announcement: "", contact_whatsapp: "", ga_measurement_id: "", social_tiktok: "", social_facebook: "", social_instagram: "", privacy_title: "Privacy policy", privacy_body: "We collect the contact and delivery details you provide when placing an order so the store owner can confirm payment, prepare your purchase, and arrange delivery. If you create an account, your email and password hash are used to sign you in and show orders placed while signed in.\n\nPayments are made directly to the bank or wallet account you choose. Payment screenshots are sent to the store through WhatsApp.\n\nFor questions about your information, contact the store using its published support link.", shipping_title: "Shipping & delivery", shipping_body: "Orders are currently prepared and dispatched by the store owner. At checkout, you’ll see the delivery fee currently set by the store.\n\nAfter you place an order:\n1. Choose a bank or wallet account at checkout.\n2. Transfer the order total and send a payment screenshot to the account’s WhatsApp number.\n3. The store owner checks payment, prepares your order, and shares courier or tracking details when available.\n\nDelivery timing and coverage can vary by destination.", contact_title: "Contact the store", contact_body: "Need help choosing a watch, checking an order, or sorting out a delivery? Start a WhatsApp chat and add your name or order number to the message.", story_title: "Made to be worn.\nChosen to be kept.", story_body: "Good design earns its place in your everyday. We bring together timepieces with thoughtful details, lasting comfort, and a point of view." });
  const [provinceFees, setProvinceFees] = useState<{ province: string; fee: string }[]>([]);
  const [openSections, setOpenSections] = useState<Record<AdminSectionKey, boolean>>({ settings: false, banners: false, categories: false, productForm: false, inventory: false, pages: false, social: false, payments: false, orders: false, profile: false });
  const toggleSection = (key: AdminSectionKey) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const [bannerForm, setBannerForm] = useState({ id: 0, eyebrow: "", title: "", body: "", image_url: "", button_label: "", button_url: "#collection", sort_order: "0", is_active: true });
  const [mode, setMode] = useState<"loading" | "login" | "setup" | "dashboard">("loading");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ path: string; id: number; description: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<"products" | "banners" | "categories" | "branding" | "">("");

  const request = useCallback(async (path: string, options: RequestInit = {}) => {
    const response = await fetch(apiUrl(path), { credentials: "include", ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Request could not be completed.");
    return result;
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true); setError("");
    try {
      const query = new URLSearchParams({ page: String(ordersPage), per_page: String(ordersPerPage) });
      if (ordersSearch.trim()) query.set("q", ordersSearch.trim());
      if (orderPaymentFilter) query.set("payment_status", orderPaymentFilter);
      if (orderStatusFilter) query.set("order_status", orderStatusFilter);
      const result = await request(`/admin/orders?${query.toString()}`);
      const rows = (result.data || []) as StoreOrder[];
      setOrders(rows);
      setOrdersMeta(result.meta || { page: ordersPage, per_page: ordersPerPage, total: rows.length, total_pages: 1 });
      setOrderDrafts((current) => ({ ...current, ...Object.fromEntries(rows.map((order) => [order.id, { payment_status: order.payment_status, order_status: order.order_status, courier_name: order.courier_name || "", tracking_number: order.tracking_number || "" }])) }));
      ordersLoadedRef.current = true;
    } catch (e) { setError((e as Error).message); }
    finally { setOrdersLoading(false); }
  }, [request, ordersPage, ordersPerPage, ordersSearch, orderPaymentFilter, orderStatusFilter]);

  const loadStoreData = useCallback(async () => {
    const [categoryResult, productResult, accountResult, settingsResult, bannerResult] = await Promise.all([request("/admin/categories"), request("/admin/products"), request("/admin/payment-accounts"), request("/admin/settings"), request("/admin/banners")]);
    setCategories(categoryResult.data || []);
    setProducts(productResult.data || []);
    setPaymentAccounts(accountResult.data || []);
    setSiteSettings((current) => ({ ...current, ...settingsResult.data, store_name: settingsResult.data.store_name || "Timepieces", store_logo_url: settingsResult.data.store_logo_url || "", currency: settingsResult.data.currency || "PKR", shipping_fee: settingsResult.data.shipping_fee || "0.00", province_shipping_fees: settingsResult.data.province_shipping_fees || "{}", announcement: settingsResult.data.announcement || "", contact_whatsapp: settingsResult.data.contact_whatsapp || "" }));
    try {
      const parsed = JSON.parse(settingsResult.data.province_shipping_fees || "{}");
      if (parsed && typeof parsed === "object") {
        setProvinceFees(Object.entries(parsed).map(([province, fee]) => ({ province, fee: String(fee) })));
      }
    } catch { setProvinceFees([]); }
    setBanners(bannerResult.data || []);
  }, [request]);

  useEffect(() => {
    request("/admin/auth/session").then((result) => {
      if (result.data) { setSession(result.data); setUsername(result.data.username); setEmail(result.data.email); setMode("dashboard"); }
      else setMode("login");
    }).catch(() => setMode("login"));
  }, [request]);

  useEffect(() => { if (mode === "dashboard") loadStoreData().catch((e) => setError(e.message)); }, [mode, loadStoreData]);
  useEffect(() => {
    if (!ordersOpen) return;
    const timer = window.setTimeout(() => { void loadOrders(); }, ordersLoadedRef.current ? 280 : 0);
    return () => window.clearTimeout(timer);
  }, [ordersOpen, ordersPage, ordersPerPage, ordersSearch, orderPaymentFilter, orderStatusFilter, loadOrders]);
  useEffect(() => {
    if (!notice && !error) return;
    const timeout = setTimeout(() => { setNotice(""); setError(""); }, error.includes("cannot be deleted because it contains") ? 7000 : 3000);
    return () => clearTimeout(timeout);
  }, [notice, error]);

  async function authenticate(event: FormEvent, action: "login" | "setup") {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const result = await request(action === "login" ? "/admin/auth/login" : "/admin/auth/bootstrap", {
        method: "POST", headers: action === "setup" ? { "X-Setup-Token": setupToken } : {},
        body: JSON.stringify({ username, email, password }),
      });
      setSession(result.data); setUsername(result.data.username); setEmail(result.data.email); setPassword(""); setSetupToken(""); setMode("dashboard");
    } catch (e) { setError((e as Error).message); }
  }

  function editProduct(product: Product) {
    const gallery = Array.isArray(product.gallery_images) ? [...product.gallery_images] : [];
    if (product.image_url && !gallery.includes(product.image_url)) gallery.unshift(product.image_url);
    const specs = Array.isArray(product.specifications) ? product.specifications.map((s) => ({ ...s })) : [];
    setForm({ id: product.id, name: product.name, brand: product.brand || "", slug: product.slug, sku: product.sku || "", description: product.description || "", category_id: String(product.category_id), price: String(product.price), compare_at_price: product.compare_at_price || "", stock_quantity: String(product.stock_quantity), image_url: product.image_url || gallery[0] || "", gallery_images: gallery, specifications: specs, is_active: Boolean(product.is_active) });
    setOpenSections((prev) => ({ ...prev, productForm: true }));
    window.setTimeout(() => document.getElementById("admin-product-form")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  async function saveCategory(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await request("/admin/categories", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify({ id: categoryId, action: categoryId ? "update" : "create", name: categoryName, slug: categorySlug, image_url: categoryImageUrl }) });
      setCategoryId(null); setCategoryName(""); setCategorySlug(""); setCategoryImageUrl(""); setNotice(categoryId ? "Category updated." : "Category added."); await loadStoreData();
    } catch (e) { setError((e as Error).message); }
  }

  async function deleteAdminItem(path: string, id: number, description: string) {
    setError(""); setNotice("");
    setDeleting(true);
    try {
      await request(path, { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify({ action: "delete", id }) });
      if (path === "/admin/categories" && categoryId === id) { setCategoryId(null); setCategoryName(""); setCategorySlug(""); setCategoryImageUrl(""); }
      if (path === "/admin/banners" && bannerForm.id === id) setBannerForm({ id: 0, eyebrow: "", title: "", body: "", image_url: "", button_label: "", button_url: "#collection", sort_order: "0", is_active: true });
      if (path === "/admin/payment-accounts" && paymentForm.id === id) setPaymentForm(emptyPayment);
      if (path === "/admin/products") { if (form.id === id) setForm(emptyProduct); setNotice("Product deleted. Historical order details are preserved."); }
      else setNotice(`${description} deleted.`);
      setPendingDelete(null); await loadStoreData();
    } catch (e) { setError((e as Error).message); setPendingDelete(null); }
    finally { setDeleting(false); }
  }

  async function deleteCategory(category: Category) {
    setPendingDelete({ path: "/admin/categories", id: category.id, description: `category “${category.name}”` });
  }

  async function deleteBanner(banner: StoreBanner) {
    setPendingDelete({ path: "/admin/banners", id: banner.id, description: `banner “${banner.title}”` });
  }

  async function deletePaymentAccount(account: PaymentAccount) {
    setPendingDelete({ path: "/admin/payment-accounts", id: account.id, description: `payment account “${account.label}”` });
  }

  function deleteProduct(product: Product) {
    setPendingDelete({ path: "/admin/products", id: product.id, description: `product “${product.name}”` });
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const body = { ...form, id: form.id, is_active: form.is_active };
      const endpoint = form.id ? "/admin/products/update" : "/admin/products";
      await request(endpoint, { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify(body) });
      setForm(emptyProduct); setNotice(form.id ? "Product updated." : "Product added."); await loadStoreData();
    } catch (e) { setError((e as Error).message); }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const result = await request("/admin/auth/profile", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify({ username, email, current_password: currentPassword, new_password: newPassword }) });
      setSession(result.data); setCurrentPassword(""); setNewPassword(""); setNotice("Owner profile updated.");
    } catch (e) { setError((e as Error).message); }
  }

  async function savePaymentAccount(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await request("/admin/payment-accounts", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify(paymentForm) });
      setPaymentForm(emptyPayment);
      setNotice("Payment method saved."); await loadStoreData();
    } catch (e) { setError((e as Error).message); }
  }

  async function saveOrder(orderId: number) {
    setError(""); setNotice("");
    try {
      const result = await request("/admin/orders", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify({ id: orderId, ...orderDrafts[orderId] }) });
      setNotice(result.data?.email_sent === true ? "Order updated. Status email sent to the customer." : result.data?.email_sent === false ? "Order updated, but the status email could not be sent. Check the mail server settings." : "Order updated."); await loadOrders();
    } catch (e) { setError((e as Error).message); }
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const feeMap: Record<string, string> = {};
      for (const row of provinceFees) {
        const p = row.province.trim();
        if (p && row.fee !== "") feeMap[p] = row.fee;
      }
      const payload = { ...siteSettings, province_shipping_fees: feeMap };
      const result = await request("/admin/settings", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify(payload) });
      setSiteSettings({ ...siteSettings, ...result.data }); window.dispatchEvent(new CustomEvent("store-name-updated", { detail: result.data.store_name })); window.dispatchEvent(new CustomEvent("store-settings-updated", { detail: result.data })); setNotice("Store settings saved.");
    } catch (e) { setError((e as Error).message); }
  }

  function updateAnnouncementLine(index: number, value: string) {
    const lines = siteSettings.announcement.split(/\r?\n/);
    while (lines.length <= index) lines.push("");
    lines[index] = value;
    setSiteSettings({ ...siteSettings, announcement: lines.join("\n") });
  }

  function addAnnouncementLine() {
    const lines = siteSettings.announcement ? siteSettings.announcement.split(/\r?\n/) : [];
    setSiteSettings({ ...siteSettings, announcement: [...lines, ""].join("\n") });
  }

  function removeAnnouncementLine(index: number) {
    const lines = siteSettings.announcement.split(/\r?\n/).filter((_, lineIndex) => lineIndex !== index);
    setSiteSettings({ ...siteSettings, announcement: lines.join("\n") });
  }

  async function saveBanner(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await request("/admin/banners", { method: "POST", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body: JSON.stringify({ ...bannerForm, sort_order: Number(bannerForm.sort_order) }) });
      setBannerForm({ id: 0, eyebrow: "", title: "", body: "", image_url: "", button_label: "", button_url: "#collection", sort_order: "0", is_active: true });
      setNotice("Banner saved."); await loadStoreData();
    } catch (e) { setError((e as Error).message); }
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>, kind: "products" | "banners" | "categories" | "branding") {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setError(""); setNotice("");
    for (const file of files) {
      if (!(["image/jpeg", "image/png", "image/webp"].includes(file.type)) || file.size > 8 * 1024 * 1024) {
        setError("Choose JPEG, PNG, or WebP images smaller than 8 MB."); event.target.value = ""; return;
      }
    }
    setUploadingKind(kind);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const body = new FormData(); body.append("image", file); body.append("kind", kind);
        const response = await fetch(apiUrl("admin/uploads"), { method: "POST", credentials: "include", headers: { "X-CSRF-Token": session?.csrf_token || "" }, body });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Image upload failed. Check that the file is JPG, PNG, or WebP and under 8 MB.");
        uploadedUrls.push(result.data.url);
      }
      if (kind === "products") {
        setForm((current) => {
          const merged = [...current.gallery_images];
          for (const url of uploadedUrls) { if (!merged.includes(url)) merged.push(url); }
          return { ...current, image_url: current.image_url || merged[0] || "", gallery_images: merged };
        });
      } else if (kind === "categories") {
        setCategoryImageUrl(uploadedUrls[0] || "");
      } else if (kind === "branding") {
        setSiteSettings((current) => ({ ...current, store_logo_url: uploadedUrls[0] || "" }));
      } else {
        setBannerForm((current) => ({ ...current, image_url: uploadedUrls[0] || current.image_url }));
      }
      setNotice(uploadedUrls.length > 1 ? `${uploadedUrls.length} images uploaded.` : "Image uploaded.");
    } catch (e) { setError((e as Error).message); }
    finally { setUploadingKind(""); event.target.value = ""; }
  }

  function addGalleryUrl() {
    const url = galleryUrlDraft.trim();
    if (!url) return;
    setForm((current) => {
      const merged = current.gallery_images.includes(url) ? current.gallery_images : [...current.gallery_images, url];
      return { ...current, image_url: current.image_url || url, gallery_images: merged };
    });
    setGalleryUrlDraft("");
  }

  function removeGalleryImage(url: string) {
    setForm((current) => {
      const nextGallery = current.gallery_images.filter((item) => item !== url);
      const nextPrimary = current.image_url === url ? (nextGallery[0] || "") : current.image_url;
      return { ...current, image_url: nextPrimary, gallery_images: nextGallery };
    });
  }

  function addSpecRow() {
    setForm((current) => ({ ...current, specifications: [...current.specifications, { label: "", value: "" }] }));
  }

  function addWatchSpecPresets() {
    const presets = ["Movement", "Case Diameter", "Case Material", "Dial Color", "Strap Material", "Water Resistance", "Crystal", "Warranty"];
    setForm((current) => {
      const existing = new Set(current.specifications.map((s) => s.label.toLowerCase()));
      const additions = presets.filter((p) => !existing.has(p.toLowerCase())).map((label) => ({ label, value: "" }));
      return { ...current, specifications: [...current.specifications, ...additions] };
    });
  }

  function updateSpecRow(index: number, key: "label" | "value", value: string) {
    setForm((current) => {
      const next = current.specifications.map((item, i) => (i === index ? { ...item, [key]: value } : item));
      return { ...current, specifications: next };
    });
  }

  function removeSpecRow(index: number) {
    setForm((current) => ({ ...current, specifications: current.specifications.filter((_, i) => i !== index) }));
  }

  async function signOut() {
    try { await request("/admin/auth/session", { method: "DELETE", headers: { "X-CSRF-Token": session?.csrf_token || "" } }); }
    finally { setSession(null); setMode("login"); }
  }

  if (mode === "loading") return <main className="admin-shell"><p>Opening store controls…</p></main>;
  if (mode !== "dashboard") return <main className="admin-shell admin-auth"><a href="/" className="admin-brand"><StoreLogo /> <StoreName /></a><div className="admin-auth-card"><p className="admin-eyebrow">Owner access</p><h1>{mode === "setup" ? "Set up your store" : "Owner sign in"}</h1><p>{mode === "setup" ? "Create the first owner account. Use the one-time setup secret from your private configuration." : "Use the store sign-in page. It recognizes your owner account automatically."}</p>{mode === "login" ? <a className="admin-primary admin-login-link" href="/account/login">Continue to sign in</a> : <form onSubmit={(e) => authenticate(e, "setup")} className="admin-form">
    <label>Username<input required value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
    <label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
    <label>Password<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
    <label>One-time setup secret<input required type="password" value={setupToken} onChange={(e) => setSetupToken(e.target.value)} /></label>
    <button className="admin-primary">Create owner account</button></form>}<button className="admin-text-button" onClick={() => { setError(""); setMode(mode === "setup" ? "login" : "setup"); }}>{mode === "setup" ? "Back to sign in" : "First time? Set up owner account"}</button><a className="admin-back" href="/">← Back to storefront</a></div>{(error || notice) && <div className={`admin-toast ${error ? "is-error" : ""}`} role={error ? "alert" : "status"}>{error || notice}</div>}</main>;

  return <main className="admin-shell"><header className="admin-header"><a className="admin-brand" href="/"><StoreLogo /> <StoreName /> <span>STORE ADMIN</span></a><div><span>Signed in as {session?.username}</span><button onClick={signOut}>Sign out</button></div></header><div className="admin-content"><div className="admin-title"><div><p className="admin-eyebrow">Store management</p><h1>Good to see you, {session?.username}</h1><p>Manage your watches and keep the catalogue up to date.</p></div><div className="admin-title-actions"><button className="admin-secondary" onClick={() => { setOpenSections((prev) => ({ ...prev, orders: true })); setOrdersOpen(true); window.setTimeout(() => document.getElementById("admin-orders")?.scrollIntoView({ behavior: "smooth" }), 60); }}>Orders{ordersMeta.total ? ` (${ordersMeta.total})` : ""}</button><a href="/" className="admin-back">View storefront ↗</a></div></div>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.settings} onClick={() => toggleSection("settings")}><div><p className="admin-eyebrow">Store identity</p><h2>Store settings</h2></div><span className="admin-collapse-arrow">{openSections.settings ? "▾" : "▸"}</span></button>{openSections.settings && <><form className="admin-form admin-grid-form" onSubmit={saveSettings}><label>Store name<input required maxLength={100} value={siteSettings.store_name} onChange={(e) => setSiteSettings({ ...siteSettings, store_name: e.target.value })} /></label><label>Store logo (navbar &amp; browser tab)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadImage(e, "branding")} /><small>{uploadingKind === "branding" ? "Uploading logo…" : "JPEG, PNG or WebP · shown in navbar and browser tab favicon"}</small>{siteSettings.store_logo_url && <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}><img className="category-admin-preview" style={{ width: 44, height: 44, borderRadius: 8, margin: 0 }} src={siteSettings.store_logo_url} alt="Store logo preview" /><input aria-label="Store logo URL" value={siteSettings.store_logo_url} onChange={(e) => setSiteSettings({ ...siteSettings, store_logo_url: e.target.value })} /><button type="button" className="admin-secondary" onClick={() => setSiteSettings({ ...siteSettings, store_logo_url: "" })}>Remove</button></div>}</label><label>Currency code<input required maxLength={3} minLength={3} value={siteSettings.currency} onChange={(e) => setSiteSettings({ ...siteSettings, currency: e.target.value.toUpperCase() })} /></label><label>Default delivery fee<input required type="number" min="0" step="0.01" value={siteSettings.shipping_fee} onChange={(e) => setSiteSettings({ ...siteSettings, shipping_fee: e.target.value })} /></label><label>Contact / WhatsApp number<input maxLength={40} value={siteSettings.contact_whatsapp} onChange={(e) => setSiteSettings({ ...siteSettings, contact_whatsapp: e.target.value })} placeholder="e.g. 03056064849" /></label><div className="wide admin-specs-block"><div className="admin-specs-head"><span>Delivery fees by province (used at checkout)</span><button type="button" className="admin-secondary" onClick={() => setProvinceFees((prev) => [...prev, { province: "", fee: siteSettings.shipping_fee || "0" }])}>+ Add province fee</button></div><datalist id="admin-province-list"><option value="Punjab" /><option value="Sindh" /><option value="Khyber Pakhtunkhwa" /><option value="Balochistan" /><option value="Islamabad Capital Territory" /><option value="Azad Jammu and Kashmir" /><option value="Gilgit-Baltistan" /></datalist>{provinceFees.length > 0 ? <div className="admin-specs-list">{provinceFees.map((row, idx) => <div className="admin-spec-row" key={idx}><input list="admin-province-list" placeholder="Province name (e.g. Punjab)" value={row.province} onChange={(e) => setProvinceFees((prev) => prev.map((item, i) => i === idx ? { ...item, province: e.target.value } : item))} /><input type="number" min="0" step="0.01" placeholder="Delivery fee" value={row.fee} onChange={(e) => setProvinceFees((prev) => prev.map((item, i) => i === idx ? { ...item, fee: e.target.value } : item))} /><button type="button" className="admin-secondary" onClick={() => setProvinceFees((prev) => prev.filter((_, i) => i !== idx))}>Remove</button></div>)}</div> : <small>No province-specific fees set. The default delivery fee above will apply to all provinces.</small>}</div><label className="wide">Announcement bar<div className="announcement-admin-list">{(siteSettings.announcement ? siteSettings.announcement.split(/\r?\n/) : [""]).map((line, index) => <div className="announcement-admin-row" key={index}><input maxLength={240} value={line} onChange={(e) => updateAnnouncementLine(index, e.target.value)} placeholder="Announcement message" /><button type="button" className="admin-secondary" aria-label="Remove announcement" onClick={() => removeAnnouncementLine(index)}>Remove</button></div>)}</div><button type="button" className="admin-secondary announcement-add-line" onClick={addAnnouncementLine}>+ Add announcement line</button><small>Add as many lines as needed. They scroll together across the announcement bar.</small></label><label className="wide">Google Analytics 4 measurement ID<input maxLength={22} value={siteSettings.ga_measurement_id} onChange={(e) => setSiteSettings({ ...siteSettings, ga_measurement_id: e.target.value })} placeholder="G-XXXXXXXXXX" /></label><div className="wide"><button className="admin-primary">Save store settings</button></div></form><p className="admin-security-note">Analytics only loads after a visitor accepts analytics cookies.</p></>}</section>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.banners} onClick={() => toggleSection("banners")}><div><p className="admin-eyebrow">Homepage feature</p><h2>Banners &amp; sale highlights <span>{banners.length}</span></h2></div><span className="admin-collapse-arrow">{openSections.banners ? "▾" : "▸"}</span></button>{openSections.banners && <><div className="admin-record-list">{banners.map((banner) => <article className="admin-record-row" key={banner.id}><button type="button" className="account-option" onClick={() => setBannerForm({ id: banner.id, eyebrow: banner.eyebrow || "", title: banner.title, body: banner.body || "", image_url: banner.image_url || "", button_label: banner.button_label || "", button_url: banner.button_url || "#collection", sort_order: String(banner.sort_order), is_active: Boolean(banner.is_active) })}><strong>{banner.title}</strong><span>{banner.eyebrow} · Order {banner.sort_order}</span><small>{banner.is_active ? "Active — click to edit" : "Hidden — click to edit"}</small></button><button type="button" className="admin-danger" onClick={() => deleteBanner(banner)}>Delete</button></article>)}</div><form className="admin-form admin-grid-form" onSubmit={saveBanner}><h3 className="wide">{bannerForm.id ? "Edit banner" : "Add banner"}</h3><label>Small heading<input maxLength={100} value={bannerForm.eyebrow} onChange={(e) => setBannerForm({ ...bannerForm, eyebrow: e.target.value })} /></label><label>Sort order<input type="number" value={bannerForm.sort_order} onChange={(e) => setBannerForm({ ...bannerForm, sort_order: e.target.value })} /></label><label className="wide">Main heading<input required maxLength={180} value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} /></label><label className="wide">Description<textarea rows={3} value={bannerForm.body} onChange={(e) => setBannerForm({ ...bannerForm, body: e.target.value })} /></label><label className="wide">Background image<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(e) => uploadImage(e, "banners")} /><small>{uploadingKind === "banners" ? "Uploading image…" : "JPEG, PNG or WebP · up to 8 MB"}</small>{bannerForm.image_url && <><img className="banner-preview" src={bannerForm.image_url} alt="Banner preview" /><span className="upload-status">Image ready to save</span><input aria-label="Uploaded banner image URL" value={bannerForm.image_url} onChange={(e) => setBannerForm({ ...bannerForm, image_url: e.target.value })} /></>}</label><label>Button text<input maxLength={60} value={bannerForm.button_label} onChange={(e) => setBannerForm({ ...bannerForm, button_label: e.target.value })} /></label><label>Button destination<input maxLength={500} value={bannerForm.button_url} onChange={(e) => setBannerForm({ ...bannerForm, button_url: e.target.value })} /></label><label className="admin-check wide"><input type="checkbox" checked={bannerForm.is_active} onChange={(e) => setBannerForm({ ...bannerForm, is_active: e.target.checked })} /> Show on the storefront</label><div className="wide admin-actions"><button className="admin-primary" disabled={uploadingKind === "banners"}>{bannerForm.id ? "Save banner" : "Add banner"}</button>{bannerForm.id > 0 && <button type="button" className="admin-secondary" onClick={() => setBannerForm({ id: 0, eyebrow: "", title: "", body: "", image_url: "", button_label: "", button_url: "#collection", sort_order: "0", is_active: true })}>Cancel edit</button>}</div></form></>}</section>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.categories} onClick={() => toggleSection("categories")}><div><p className="admin-eyebrow">Organize</p><h2>Categories <span>{categories.length}</span></h2></div><span className="admin-collapse-arrow">{openSections.categories ? "▾" : "▸"}</span></button>{openSections.categories && <><div className="admin-record-list">{categories.map((category) => <article className="admin-record-row" key={category.id}><button type="button" className="account-option" onClick={() => { setCategoryId(category.id); setCategoryName(category.name); setCategorySlug(category.slug); setCategoryImageUrl(category.image_url || ""); }}><strong>{category.name}</strong><span>{category.slug}</span><small>{category.product_count} products · click to edit</small></button><button type="button" className="admin-danger" onClick={() => deleteCategory(category)}>Delete</button></article>)}</div><form className="admin-form" onSubmit={saveCategory}><h3>{categoryId ? "Edit category" : "Add a category"}</h3><label>Name<input required maxLength={120} value={categoryName} onChange={(e) => { setCategoryName(e.target.value); setCategorySlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} /></label><label>URL slug<input required maxLength={140} value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} /></label><label>Category picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadImage(e, "categories")} /><small>{uploadingKind === "categories" ? "Uploading picture…" : "JPEG, PNG or WebP · up to 8 MB"}</small>{categoryImageUrl && <><img className="category-admin-preview" src={categoryImageUrl} alt="Category preview" /><input aria-label="Category image URL" value={categoryImageUrl} onChange={(e) => setCategoryImageUrl(e.target.value)} /></>}</label><div className="admin-actions"><button className="admin-primary" disabled={uploadingKind === "categories"}>{categoryId ? "Save category" : "Add category"}</button>{categoryId && <button type="button" className="admin-secondary" onClick={() => { setCategoryId(null); setCategoryName(""); setCategorySlug(""); setCategoryImageUrl(""); }}>Cancel edit</button>}</div></form></>}</section>
    <div className="admin-columns admin-columns-single"><section className="admin-panel" id="admin-product-form"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.productForm} onClick={() => toggleSection("productForm")}><div><p className="admin-eyebrow">Catalogue</p><h2>{form.id ? "Edit watch" : "Add a watch"}</h2></div><span className="admin-collapse-arrow">{openSections.productForm ? "▾" : "▸"}</span></button>{openSections.productForm && <form className="admin-form admin-grid-form" onSubmit={saveProduct}>
      <label className="wide">Product name<input required maxLength={180} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} /></label>
      <label>Brand<input maxLength={120} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Seiko" /></label><label>URL slug<input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label><label>SKU<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label>
      <label>Category<select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}><option value="">Choose category</option>{categories.filter((c) => Boolean(c.is_active)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Price<input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
      <label>Compare at price<input type="number" min="0" step="0.01" value={form.compare_at_price} onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })} /></label>
      <label>Stock<input required type="number" min="0" step="1" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} /></label>
      <div className="wide admin-gallery-block">
        <label>Product pictures (upload or add as many as you want)
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadImage(e, "products")} />
          <small>{uploadingKind === "products" ? "Uploading images…" : "Select one or multiple JPEG, PNG or WebP images · up to 8 MB each"}</small>
        </label>
        <div className="admin-gallery-url-row">
          <input value={galleryUrlDraft} onChange={(e) => setGalleryUrlDraft(e.target.value)} placeholder="Or paste an image URL (https://... or /uploads/...)" />
          <button type="button" className="admin-secondary" onClick={addGalleryUrl}>+ Add URL</button>
        </div>
        {form.gallery_images.length > 0 && (
          <div className="admin-gallery-grid">
            {form.gallery_images.map((url, idx) => (
              <div className={`admin-gallery-item${form.image_url === url ? " is-primary" : ""}`} key={`${url}-${idx}`}>
                <img src={url} alt={`Product ${idx + 1}`} />
                <div className="admin-gallery-item-actions">
                  <button type="button" onClick={() => setForm({ ...form, image_url: url })}>{form.image_url === url ? "Primary" : "Set primary"}</button>
                  <button type="button" className="danger" onClick={() => removeGalleryImage(url)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <label className="wide">Description<textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <div className="wide admin-specs-block">
        <div className="admin-specs-head">
          <span>Item page detail fields (shown on product page)</span>
          <div className="admin-specs-head-actions">
            <button type="button" className="admin-secondary" onClick={addWatchSpecPresets}>+ Watch presets</button>
            <button type="button" className="admin-secondary" onClick={addSpecRow}>+ Add field</button>
          </div>
        </div>
        {form.specifications.length > 0 ? (
          <div className="admin-specs-list">
            {form.specifications.map((spec, index) => (
              <div className="admin-spec-row" key={index}>
                <input maxLength={80} placeholder="Field name (e.g. Movement)" value={spec.label} onChange={(e) => updateSpecRow(index, "label", e.target.value)} />
                <input maxLength={240} placeholder="Value (e.g. Automatic)" value={spec.value} onChange={(e) => updateSpecRow(index, "value", e.target.value)} />
                <button type="button" className="admin-secondary" onClick={() => removeSpecRow(index)}>Remove</button>
              </div>
            ))}
          </div>
        ) : (
          <small>No custom fields yet. Click “+ Add field” or “+ Watch presets” to add specifications shown on the item page.</small>
        )}
      </div>
      {form.id && <label className="admin-check"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Product is active</label>}
      <div className="wide admin-actions"><button className="admin-primary">{form.id ? "Save changes" : "Add product"}</button>{form.id && <button type="button" className="admin-secondary" onClick={() => setForm(emptyProduct)}>Cancel edit</button>}</div>
    </form>}</section>
    </div>
<section className="admin-panel inventory-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.inventory} onClick={() => toggleSection("inventory")}><div><p className="admin-eyebrow">Current inventory</p><h2>Products <span>{products.length}</span></h2></div><span className="admin-collapse-arrow">{openSections.inventory ? "▾" : "▸"}</span></button>{openSections.inventory && <><div className="admin-section-toolbar"><button className="admin-secondary" onClick={async () => { setError(""); setNotice(""); try { await loadStoreData(); setNotice("Store data refreshed."); } catch (e) { setError((e as Error).message); } }}>Refresh list</button></div>{products.length ? <div className="inventory-table-wrap"><table className="inventory-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>{products.map((p) => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.sku || p.slug}</small></td><td>{p.category_name}</td><td>{p.price}</td><td>{p.stock_quantity}</td><td>{p.is_active ? "Active" : "Hidden"}</td><td><div className="inventory-row-actions"><button className="table-edit" onClick={() => editProduct(p)}>Edit</button><button type="button" className="table-delete" onClick={() => deleteProduct(p)}>Delete</button></div></td></tr>)}</tbody></table></div> : <div className="admin-empty">No products yet. Add your first watch above.</div>}</>}</section>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.pages} onClick={() => toggleSection("pages")}><div><p className="admin-eyebrow">Storefront copy</p><h2>Store pages &amp; our story</h2></div><span className="admin-collapse-arrow">{openSections.pages ? "▾" : "▸"}</span></button>{openSections.pages && <><p className="admin-panel-copy">Edit the text shown on the public contact, privacy policy, shipping page, and homepage story section.</p><form className="admin-form admin-grid-form" onSubmit={saveSettings}><label>Contact page title<input maxLength={180} value={siteSettings.contact_title} onChange={(e) => setSiteSettings({ ...siteSettings, contact_title: e.target.value })} /></label><label>Privacy page title<input maxLength={180} value={siteSettings.privacy_title} onChange={(e) => setSiteSettings({ ...siteSettings, privacy_title: e.target.value })} /></label><label className="wide">Contact page text<textarea rows={4} maxLength={12000} value={siteSettings.contact_body} onChange={(e) => setSiteSettings({ ...siteSettings, contact_body: e.target.value })} /></label><label className="wide">Privacy policy text<textarea rows={7} maxLength={12000} value={siteSettings.privacy_body} onChange={(e) => setSiteSettings({ ...siteSettings, privacy_body: e.target.value })} /></label><label>Shipping page title<input maxLength={180} value={siteSettings.shipping_title} onChange={(e) => setSiteSettings({ ...siteSettings, shipping_title: e.target.value })} /></label><label>Our story heading<input maxLength={240} value={siteSettings.story_title} onChange={(e) => setSiteSettings({ ...siteSettings, story_title: e.target.value })} /></label><label className="wide">Shipping &amp; delivery text<textarea rows={7} maxLength={12000} value={siteSettings.shipping_body} onChange={(e) => setSiteSettings({ ...siteSettings, shipping_body: e.target.value })} /></label><label className="wide">Our story text<textarea rows={4} maxLength={4000} value={siteSettings.story_body} onChange={(e) => setSiteSettings({ ...siteSettings, story_body: e.target.value })} /></label><div className="wide"><button className="admin-primary">Save page content</button></div></form></>}</section>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.social} onClick={() => toggleSection("social")}><div><p className="admin-eyebrow">Store footer</p><h2>Social links</h2></div><span className="admin-collapse-arrow">{openSections.social ? "▾" : "▸"}</span></button>{openSections.social && <><p className="admin-panel-copy">Add a full profile URL to show its icon in the storefront footer. Leave a field empty to hide that icon.</p><form className="admin-form admin-grid-form" onSubmit={saveSettings}><label>TikTok profile URL<input type="url" maxLength={500} value={siteSettings.social_tiktok} onChange={(e) => setSiteSettings({ ...siteSettings, social_tiktok: e.target.value })} placeholder="https://www.tiktok.com/@yourstore" /></label><label>Facebook page URL<input type="url" maxLength={500} value={siteSettings.social_facebook} onChange={(e) => setSiteSettings({ ...siteSettings, social_facebook: e.target.value })} placeholder="https://www.facebook.com/yourstore" /></label><label className="wide">Instagram profile URL<input type="url" maxLength={500} value={siteSettings.social_instagram} onChange={(e) => setSiteSettings({ ...siteSettings, social_instagram: e.target.value })} placeholder="https://www.instagram.com/yourstore" /></label><div className="wide"><button className="admin-primary">Save footer links</button></div></form></>}</section>
<section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.payments} onClick={() => toggleSection("payments")}><div><p className="admin-eyebrow">Checkout options</p><h2>Payment methods <span>{paymentAccounts.length}</span></h2></div><span className="admin-collapse-arrow">{openSections.payments ? "▾" : "▸"}</span></button>{openSections.payments && <><div className="admin-record-list">{paymentAccounts.map((account) => <article className="admin-record-row" key={account.id}><button type="button" className="account-option" onClick={() => setPaymentForm({ id: account.id, label: account.label, provider: account.provider, payment_type: account.payment_type || "advance", advance_percentage: String(Number(account.advance_percentage ?? 100)), account_title: account.account_title, account_name: account.account_name || "", account_number: account.account_number, instructions: account.instructions || "", whatsapp_number: account.whatsapp_number || "", is_active: Boolean(account.is_active) })}><strong>{account.label}</strong><span>{account.payment_type === "cod" ? "Cash on Delivery" : account.payment_type === "online" ? "Online Payment" : `Advance (${Number(account.advance_percentage ?? 100)}%)`} · {account.provider}{account.account_name ? ` · ${account.account_name}` : ""} · {account.account_number}</span><small>{account.is_active ? "Active — click to edit" : "Hidden — click to edit"}</small></button><button type="button" className="admin-danger" onClick={() => deletePaymentAccount(account)}>Delete</button></article>)}</div><form className="admin-form payment-form" onSubmit={savePaymentAccount}><h3>{paymentForm.id ? "Edit payment method" : "Add payment method"}</h3><div className="admin-grid-form"><label>Method type<select value={paymentForm.payment_type} onChange={(e) => { const nextType = e.target.value as "advance" | "cod" | "online"; setPaymentForm({ ...paymentForm, payment_type: nextType, advance_percentage: nextType === "cod" ? "0" : nextType === "online" ? "100" : (paymentForm.advance_percentage === "0" ? "100" : paymentForm.advance_percentage), provider: nextType === "cod" && !paymentForm.provider ? "Cash on Delivery" : paymentForm.provider }); }}><option value="advance">Advance payment</option><option value="online">Online payment</option><option value="cod">Cash on Delivery (COD)</option></select></label>{paymentForm.payment_type === "advance" && <label>Advance percentage (%)<input required type="number" min="1" max="100" step="1" value={paymentForm.advance_percentage} onChange={(e) => setPaymentForm({ ...paymentForm, advance_percentage: e.target.value })} /><small>Set 100 for full advance, or e.g. 20 for 20% advance.</small></label>}<label>{paymentForm.payment_type === "cod" ? "Method name" : "Bank or wallet name"}<input required={paymentForm.payment_type !== "cod"} placeholder={paymentForm.payment_type === "cod" ? "Cash on Delivery" : "e.g. Meezan Bank / SadaPay / JazzCash"} value={paymentForm.provider} onChange={(e) => setPaymentForm({ ...paymentForm, provider: e.target.value })} /></label>{paymentForm.payment_type !== "cod" && <><label>Account title<input required value={paymentForm.account_title} onChange={(e) => setPaymentForm({ ...paymentForm, account_title: e.target.value })} /></label>{paymentForm.payment_type === "online" && <label>Account name<input value={paymentForm.account_name} onChange={(e) => setPaymentForm({ ...paymentForm, account_name: e.target.value })} placeholder="Account holder / branch name" /></label>}<label>Account number<input required value={paymentForm.account_number} onChange={(e) => setPaymentForm({ ...paymentForm, account_number: e.target.value })} /></label></>}<label>WhatsApp number<input value={paymentForm.whatsapp_number} onChange={(e) => setPaymentForm({ ...paymentForm, whatsapp_number: e.target.value })} placeholder="e.g. 03056064849" /></label><label className="wide">Instructions<input value={paymentForm.instructions} onChange={(e) => setPaymentForm({ ...paymentForm, instructions: e.target.value })} /></label></div><label className="admin-check"><input type="checkbox" checked={paymentForm.is_active} onChange={(e) => setPaymentForm({ ...paymentForm, is_active: e.target.checked })} /> Show at checkout</label><div className="admin-actions"><button className="admin-primary">{paymentForm.id ? "Save method" : "Add payment method"}</button>{paymentForm.id > 0 && <button type="button" className="admin-secondary" onClick={() => setPaymentForm(emptyPayment)}>Cancel edit</button>}</div></form></>}</section>
<section className="admin-panel admin-orders-panel" id="admin-orders"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.orders} onClick={() => { const next = !openSections.orders; setOpenSections((prev) => ({ ...prev, orders: next })); if (next) setOrdersOpen(true); }}><div><p className="admin-eyebrow">Manual fulfillment</p><h2>Orders <span>{ordersLoadedRef.current ? ordersMeta.total : "—"}</span></h2></div><span className="admin-collapse-arrow">{openSections.orders ? "▾" : "▸"}</span></button>{openSections.orders && <><div className="orders-heading-actions"><p className="admin-panel-copy">Search, filter, and update orders without loading the whole history at once.</p><button className="admin-secondary" title="Refresh current order results" onClick={() => { setNotice("Order list refreshed."); void loadOrders(); }}>Refresh list</button></div><div className="orders-toolbar"><label className="orders-search">Search orders<input type="search" value={ordersSearch} onChange={(e) => { setOrdersSearch(e.target.value); setOrdersPage(1); }} placeholder="Order number, customer, email or phone" /></label><label>Payment status<select value={orderPaymentFilter} onChange={(e) => { setOrderPaymentFilter(e.target.value); setOrdersPage(1); }}><option value="">All payment statuses</option><option value="awaiting_proof">Awaiting proof</option><option value="proof_submitted">Proof received</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option><option value="refunded">Refunded</option></select></label><label>Order status<select value={orderStatusFilter} onChange={(e) => { setOrderStatusFilter(e.target.value); setOrdersPage(1); }}><option value="">All order statuses</option><option value="pending">Pending</option><option value="processing">In progress</option><option value="shipped">Dispatched</option><option value="delivered">Completed</option><option value="cancelled">Cancelled</option></select></label><label>Per page<select value={ordersPerPage} onChange={(e) => { setOrdersPerPage(Number(e.target.value)); setOrdersPage(1); }}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label></div>{ordersLoading ? <div className="admin-empty">Loading orders…</div> : orders.length ? <div className="admin-orders">{orders.map((order) => { const draft = orderDrafts[order.id] || { payment_status: order.payment_status, order_status: order.order_status, courier_name: order.courier_name || "", tracking_number: order.tracking_number || "" }; return <article className="admin-order" key={order.id}><div className="order-summary"><strong>{order.order_number}</strong><span>{order.customer_name} · {order.customer_phone}</span>{order.customer_email && <span>{order.customer_email}</span>}<span>{order.total} · {new Date(order.created_at).toLocaleDateString()}</span><span>{addressText(order.shipping_address)}</span><span>{order.items.map((item) => `${item.product_name} × ${item.quantity}`).join(" · ")}</span><a href={customerWhatsApp(order, siteSettings.store_name)} target="_blank" rel="noreferrer">WhatsApp customer ↗</a></div><div className="order-controls"><label>Payment<select value={draft.payment_status} onChange={(e) => setOrderDrafts({ ...orderDrafts, [order.id]: { ...draft, payment_status: e.target.value } })}><option value="awaiting_proof">Awaiting proof</option><option value="proof_submitted">Proof received</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option><option value="refunded">Refunded</option></select></label><label>Delivery<select value={draft.order_status} onChange={(e) => setOrderDrafts({ ...orderDrafts, [order.id]: { ...draft, order_status: e.target.value } })}><option value="pending">Pending</option><option value="processing">In progress</option><option value="shipped">Dispatch</option><option value="delivered">Completed</option><option value="cancelled">Cancelled</option></select></label><label>Courier<input value={draft.courier_name} onChange={(e) => setOrderDrafts({ ...orderDrafts, [order.id]: { ...draft, courier_name: e.target.value } })} placeholder="Optional" /></label><label>Tracking number<input value={draft.tracking_number} onChange={(e) => setOrderDrafts({ ...orderDrafts, [order.id]: { ...draft, tracking_number: e.target.value } })} placeholder="Optional" /></label><button className="admin-secondary" onClick={() => saveOrder(order.id)}>Save order</button></div></article>; })}</div> : <div className="admin-empty">No orders match these filters.</div>}<div className="orders-pagination"><span>Showing {ordersMeta.total ? (ordersMeta.page - 1) * ordersMeta.per_page + 1 : 0}–{Math.min(ordersMeta.page * ordersMeta.per_page, ordersMeta.total)} of {ordersMeta.total}</span><div><button className="admin-secondary" disabled={ordersLoading || ordersPage <= 1} onClick={() => setOrdersPage((page) => Math.max(1, page - 1))}>← Previous</button><span>Page {ordersMeta.page} of {ordersMeta.total_pages}</span><button className="admin-secondary" disabled={ordersLoading || ordersPage >= ordersMeta.total_pages} onClick={() => setOrdersPage((page) => page + 1)}>Next →</button></div></div></>}</section><section className="admin-panel"><button type="button" className="admin-collapse-toggle" aria-expanded={openSections.profile} onClick={() => toggleSection("profile")}><div><p className="admin-eyebrow">Owner account</p><h2>Profile &amp; password</h2></div><span className="admin-collapse-arrow">{openSections.profile ? "▾" : "▸"}</span></button>{openSections.profile && <form className="admin-form" onSubmit={saveProfile}><label>Username<input required value={username} onChange={(e) => setUsername(e.target.value)} /></label><label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Current password<input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label><label>New password<input type="password" minLength={12} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current" /></label><button className="admin-secondary">Update profile</button></form>}</section>
    {pendingDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setPendingDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description"><p className="admin-eyebrow">Confirm deletion</p><h2 id="delete-dialog-title">Delete {pendingDelete.description}?</h2><p id="delete-dialog-description">This cannot be undone. {pendingDelete.path === "/admin/categories" ? "A category with products cannot be deleted. Move its products to another category first." : pendingDelete.path === "/admin/products" ? "Historical order line details will remain saved; products with stock reserved for pending orders are protected." : "Related historical orders will be kept."}</p><div className="admin-confirm-actions"><button type="button" className="admin-secondary" disabled={deleting} onClick={() => setPendingDelete(null)}>Cancel</button><button type="button" className="admin-danger-confirm" disabled={deleting} onClick={() => deleteAdminItem(pendingDelete.path, pendingDelete.id, pendingDelete.description)}>{deleting ? "Deleting…" : "Delete"}</button></div></section></div>}    <p className="admin-security-note">Product prices, stock, and owner access are checked by the PHP API. Never share your one-time setup secret.</p></div>{(error || notice) && <div className={`admin-toast ${error ? "is-error" : ""}`} role={error ? "alert" : "status"}>{error || notice}</div>}</main>;
}
