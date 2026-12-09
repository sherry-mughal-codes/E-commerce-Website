"use client";

import { useEffect, useMemo, useState } from "react";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { apiUrl } from "@/lib/api";
import { addToCart, readCart } from "@/lib/cart";
import { whatsappLink } from "@/lib/whatsapp";
import { readWishlist, toggleWishlist } from "@/lib/wishlist";

type SpecItem = { label: string; value: string };
type Product = {
  id: number;
  name: string;
  brand: string | null;
  slug: string;
  sku: string | null;
  description: string | null;
  price: string;
  compare_at_price: string | null;
  stock_quantity: number;
  image_url: string | null;
  gallery_images?: string[];
  specifications?: SpecItem[];
  category_id: number;
  category_name: string;
  category_slug: string;
};

type PaymentAccount = { id: number; whatsapp_number: string | null };

function WatchMark() {
  return (
    <svg className="watch-mark" viewBox="0 0 100 140" aria-hidden="true">
      <rect x="36" y="0" width="28" height="140" rx="12" fill="#3d3934" />
      <rect x="17" y="31" width="66" height="78" rx="25" fill="#b88b51" />
      <circle cx="50" cy="70" r="29" fill="#f5eee2" stroke="#756044" strokeWidth="3" />
      <circle cx="50" cy="70" r="2.5" fill="#302b24" />
      <path d="M50 70V49M50 70l17 10" stroke="#302b24" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 44v4M50 92v4M24 70h4M72 70h4" stroke="#9d7a45" strokeWidth="2" />
    </svg>
  );
}

export default function ProductDetailPage() {
  const [slug, setSlug] = useState<string>("");
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [currency, setCurrency] = useState("PKR");
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [customerSignedIn, setCustomerSignedIn] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("slug")?.trim() || "";
    setSlug(s);
    if (!s) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    fetch(apiUrl(`products?slug=${encodeURIComponent(s)}`), { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok || !j.data) throw new Error("Not found");
        setProduct(j.data);
        setActiveImage(0);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));

    fetch(apiUrl("site-settings"), { cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data?.currency) setCurrency(r.data.currency);
        const settingWa = r.data?.contact_whatsapp?.trim();
        if (settingWa) {
          setWhatsAppNumber(settingWa);
          return;
        }
        return fetch(apiUrl("payment-accounts"))
          .then((res) => res.json())
          .then((res) => {
            const list = (res.data || []) as PaymentAccount[];
            const found = list.find((a) => a.whatsapp_number && a.whatsapp_number.trim() !== "");
            if (found?.whatsapp_number) setWhatsAppNumber(found.whatsapp_number);
          });
      })
      .catch(() => {});

    fetch(apiUrl("auth/customer/session"), { credentials: "include" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data) {
          setCustomerSignedIn(true);
          setWishlistIds(readWishlist());
        }
      })
      .catch(() => {});

    const syncCart = () => setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    syncCart();
    window.addEventListener("store-cart-updated", syncCart);
    return () => window.removeEventListener("store-cart-updated", syncCart);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const images = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];
    if (product.image_url) list.push(product.image_url);
    if (Array.isArray(product.gallery_images)) {
      for (const url of product.gallery_images) {
        if (url && !list.includes(url)) list.push(url);
      }
    }
    return list;
  }, [product]);

  const detailFields = useMemo(() => {
    if (!product) return [];
    const fields: SpecItem[] = [];
    if (product.brand) fields.push({ label: "Brand", value: product.brand });
    if (product.category_name) fields.push({ label: "Category", value: product.category_name });
    if (product.sku) fields.push({ label: "Reference / SKU", value: product.sku });
    if (Array.isArray(product.specifications)) {
      for (const spec of product.specifications) {
        if (spec.label && spec.value) fields.push(spec);
      }
    }
    return fields;
  }, [product]);

  function handleAddToBag() {
    if (!product || product.stock_quantity <= 0) return;
    for (let i = 0; i < quantity; i++) {
      addToCart(product.id);
    }
    setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    setToast(`${product.name} (${quantity}) added to your bag.`);
  }

  async function handleToggleWishlist() {
    if (!product) return;
    if (!customerSignedIn) {
      window.location.assign(`/account/login?next=${encodeURIComponent(`/product?slug=${slug}`)}`);
      return;
    }
    setWishlistIds(toggleWishlist(product.id));
  }

  const priceNum = Number(product?.price || 0);
  const compareNum = Number(product?.compare_at_price || 0);
  const discountPct = compareNum > priceNum ? Math.round(((compareNum - priceNum) / compareNum) * 100) : 0;
  const isSaved = product ? wishlistIds.includes(product.id) : false;
  const productUrl = typeof window !== "undefined" ? window.location.href : "";
  const waInquiry = product && whatsAppNumber
    ? whatsappLink(
        whatsAppNumber,
        `Hello, I am interested in this watch:\n${product.name} (${currency} ${priceNum.toLocaleString("en-PK")})\n${productUrl}`
      )
    : "";

  return (
    <main className="product-detail-shell">
      <StorefrontHeader activeNav="shop" cartCountOverride={cartCount} />

      <div className="product-detail-wrap">
        {loading ? (
          <div className="product-detail-loading">
            <div className="loading-box" />
            <div className="loading-box" />
          </div>
        ) : notFound || !product ? (
          <div className="empty-state">
            <span className="empty-icon">◈</span>
            <h3>Watch not found</h3>
            <p>This watch may have been removed or is currently unavailable.</p>
            <a className="button button-gold" href="/#collection" style={{ marginTop: 18 }}>
              Return to collection <span>→</span>
            </a>
          </div>
        ) : (
          <>
            <nav className="product-breadcrumb" aria-label="Breadcrumb">
              <a href="/">Home</a>
              <span>/</span>
              <a href={`/?category=${encodeURIComponent(product.category_slug)}#collection`}>{product.category_name}</a>
              <span>/</span>
              <span>{product.name}</span>
            </nav>

            <section className="product-detail-grid">
              <div className="product-gallery">
                <div className="product-gallery-main">
                  {images.length > 0 ? (
                    <img src={images[activeImage] || images[0]} alt={`${product.name} view ${activeImage + 1}`} />
                  ) : (
                    <WatchMark />
                  )}
                  <span className={product.stock_quantity > 0 ? "stock-in" : "stock-out"}>
                    {product.stock_quantity > 0 ? "In stock" : "Out of stock"}
                  </span>
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="gallery-arrow prev"
                        aria-label="Previous image"
                        onClick={() => setActiveImage((prev) => (prev - 1 + images.length) % images.length)}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        className="gallery-arrow next"
                        aria-label="Next image"
                        onClick={() => setActiveImage((prev) => (prev + 1) % images.length)}
                      >
                        ›
                      </button>
                    </>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="product-gallery-thumbs" role="list" aria-label="Product thumbnails">
                    {images.map((imgUrl, idx) => (
                      <button
                        type="button"
                        key={`${imgUrl}-${idx}`}
                        className={`gallery-thumb${idx === activeImage ? " is-active" : ""}`}
                        onClick={() => setActiveImage(idx)}
                        aria-label={`View image ${idx + 1}`}
                      >
                        <img src={imgUrl} alt={`${product.name} thumbnail ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="product-info-col">
                <p className="eyebrow">
                  {product.brand ? `${product.brand} · ` : ""}
                  {product.category_name}
                </p>
                <h1>{product.name}</h1>

                <div className="product-detail-price">
                  <strong>
                    {currency} {priceNum.toLocaleString("en-PK")}
                  </strong>
                  {compareNum > priceNum && (
                    <>
                      <del>
                        {currency} {compareNum.toLocaleString("en-PK")}
                      </del>
                      <span className="discount-pill">Save {discountPct}%</span>
                    </>
                  )}
                </div>

                <p className="product-stock-note">
                  {product.stock_quantity > 5
                    ? `In stock (${product.stock_quantity} available)`
                    : product.stock_quantity > 0
                      ? `Low stock — only ${product.stock_quantity} left`
                      : "Currently sold out"}
                </p>

                {product.description && <p className="product-detail-description">{product.description}</p>}

                <div className="product-purchase-row">
                  <div className="qty-stepper" aria-label="Quantity">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1 || product.stock_quantity <= 0}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={quantity >= Math.min(20, product.stock_quantity) || product.stock_quantity <= 0}
                      onClick={() => setQuantity((q) => Math.min(20, product.stock_quantity, q + 1))}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="button button-gold product-add-cta"
                    disabled={product.stock_quantity <= 0}
                    onClick={handleAddToBag}
                  >
                    {product.stock_quantity > 0 ? "Add to bag" : "Sold out"} <span>＋</span>
                  </button>

                  <button
                    type="button"
                    className={`product-detail-wish${isSaved ? " selected" : ""}`}
                    onClick={handleToggleWishlist}
                    aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
                    title={isSaved ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" />
                    </svg>
                  </button>
                </div>

                {waInquiry && (
                  <a className="product-wa-link" href={waInquiry} target="_blank" rel="noopener noreferrer">
                    Ask about this watch on WhatsApp ↗
                  </a>
                )}

                {detailFields.length > 0 && (
                  <div className="product-specs-card">
                    <h2>Watch specifications</h2>
                    <dl className="product-specs-list">
                      {detailFields.map((field, index) => (
                        <div className="product-spec-row" key={`${field.label}-${index}`}>
                          <dt>{field.label}</dt>
                          <dd>{field.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      <StorefrontFooter />
      {toast && (
        <div className="store-toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
