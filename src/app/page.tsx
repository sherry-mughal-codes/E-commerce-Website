"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { apiUrl } from "@/lib/api";
import { addToCart, readCart } from "@/lib/cart";
import { clearWishlist, readWishlist, toggleWishlist } from "@/lib/wishlist";

type Product = {
  id: number;
  name: string;
  brand: string | null;
  slug: string;
  price: string;
  compare_at_price: string | null;
  stock_quantity: number;
  image_url: string | null;
  category_name: string;
  category_slug: string;
};
type Category = { id: number; name: string; slug: string; image_url: string | null; product_count: number };
type Banner = {
  id: number;
  eyebrow: string | null;
  title: string;
  body: string | null;
  image_url: string | null;
  button_label: string | null;
  button_url: string | null;
};
type AdminSession = { username: string };
type CustomerSession = { name?: string; email?: string };
type SocialLinks = { social_tiktok: string; social_facebook: string; social_instagram: string };

function money(value: string | number) {
  return `PKR ${Number(value).toLocaleString("en-PK")}`;
}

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

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [bestSellerPage, setBestSellerPage] = useState(0);
  const [collectionPage, setCollectionPage] = useState(0);
  const [categoryPage, setCategoryPage] = useState(0);
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [customer, setCustomer] = useState<CustomerSession | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [toast, setToast] = useState("");
  const [signupOpen, setSignupOpen] = useState(false);
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [signupBusy, setSignupBusy] = useState(false);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>({
    social_tiktok: "",
    social_facebook: "",
    social_instagram: "",
  });
  const [storyTitle, setStoryTitle] = useState("Made to be worn.\nChosen to be kept.");
  const [storyBody, setStoryBody] = useState(
    "Good design earns its place in your everyday. We bring together timepieces with thoughtful details, lasting comfort, and a point of view."
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [brandFilter, setBrandFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const load = useCallback(async (path: string) => {
    const r = await fetch(apiUrl(path), { credentials: "include", cache: "no-store" });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Could not load store data.");
    return j.data;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const cat = params.get("category");
    if (q) setSearchTerm(q.toLowerCase());
    if (cat) setCategoryFilter(cat);

    load("products").then(setProducts).catch(() => setProducts([]));
    load("products/best-sellers").then(setBestSellers).catch(() => setBestSellers([]));
    load("categories").then(setCategories).catch(() => setCategories([]));
    load("banners").then(setBanners).catch(() => setBanners([]));
    load("site-settings")
      .then((settings) => {
        setSocialLinks({
          social_tiktok: settings.social_tiktok || "",
          social_facebook: settings.social_facebook || "",
          social_instagram: settings.social_instagram || "",
        });
        setStoryTitle(settings.story_title || "Made to be worn.\nChosen to be kept.");
        setStoryBody(
          settings.story_body ||
            "Good design earns its place in your everyday. We bring together timepieces with thoughtful details, lasting comfort, and a point of view."
        );
      })
      .catch(() => {});

    load("admin/auth/session").then(setAdmin).catch(() => setAdmin(null));
    load("auth/customer/session")
      .then((session) => {
        setCustomer(session);
        if (!session) clearWishlist();
        setWishlistIds(session ? readWishlist() : []);
      })
      .catch(() => {
        setCustomer(null);
        clearWishlist();
        setWishlistIds([]);
      });
    setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    const sync = () => setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    window.addEventListener("store-cart-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("store-cart-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [load]);

  useEffect(() => {
    const syncWishlist = () => setWishlistIds(customer ? readWishlist() : []);
    window.addEventListener("store-wishlist-updated", syncWishlist);
    window.addEventListener("storage", syncWishlist);
    return () => {
      window.removeEventListener("store-wishlist-updated", syncWishlist);
      window.removeEventListener("storage", syncWishlist);
    };
  }, [customer]);

  useEffect(() => {
    if (banners.length < 2) {
      setActiveBannerIndex(0);
      return;
    }
    const timer = window.setInterval(
      () => setActiveBannerIndex((current) => (current + 1) % banners.length),
      3000
    );
    return () => window.clearInterval(timer);
  }, [banners.length]);

  useEffect(() => setBestSellerPage(0), [bestSellers.length]);
  useEffect(() => setCategoryPage(0), [categories.length]);
  useEffect(() => setCollectionPage(0), [searchTerm, sortBy, brandFilter, categoryFilter]);

  // Ensure hash links like /#categories or /#about scroll smoothly after async data renders
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash || hash === "top") return;
    const timer = window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [categories.length, products.length]);

  useEffect(() => {
    const refreshInventory = () => {
      load("products").then(setProducts).catch(() => {});
      load("products/best-sellers").then(setBestSellers).catch(() => {});
    };
    const timer = window.setInterval(refreshInventory, 5000);
    window.addEventListener("focus", refreshInventory);
    window.addEventListener("visibilitychange", refreshInventory);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshInventory);
      window.removeEventListener("visibilitychange", refreshInventory);
    };
  }, [load]);

  useEffect(() => {
    if (admin || customer || sessionStorage.getItem("store-signup-dismissed")) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (window.scrollY > 380 && !timer) timer = setTimeout(() => setSignupOpen(true), 12000);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [admin, customer]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const dismissSignup = () => {
    sessionStorage.setItem("store-signup-dismissed", "1");
    setSignupOpen(false);
  };

  async function register(event: FormEvent) {
    event.preventDefault();
    setSignupError("");
    setSignupBusy(true);
    try {
      if (!/^[^\s@]+@gmail\.com$/i.test(signupEmail.trim()))
        throw new Error("Please use a valid @gmail.com address.");
      const response = await fetch(apiUrl("auth/customer/register"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: signupName, email: signupEmail.trim(), password: signupPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create your account.");
      setCustomer(result.data);
      dismissSignup();
      setToast("Your account is ready. Welcome in.");
    } catch (error) {
      setSignupError(error instanceof Error ? error.message : "Could not create your account.");
    } finally {
      setSignupBusy(false);
    }
  }

  function addProduct(product: Product) {
    if (product.stock_quantity <= 0) {
      setToast("This watch is currently out of stock.");
      return;
    }
    addToCart(product.id);
    setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    setToast(`${product.name} added to your bag.`);
  }

  async function saveWishlist(product: Product) {
    let signedIn = Boolean(customer);
    if (!signedIn) {
      try {
        const response = await fetch(apiUrl("auth/customer/session"), { credentials: "include" });
        const result = await response.json();
        if (result.data) {
          setCustomer(result.data);
          signedIn = true;
        }
      } catch {}
    }
    if (!signedIn) {
      window.location.assign("/account/login?next=%2Fwishlist");
      return;
    }
    setWishlistIds(toggleWishlist(product.id));
  }

  const hero = banners[activeBannerIndex] || banners[0];
  const brands = [
    ...new Set(products.map((p) => p.brand?.trim()).filter((brand): brand is string => Boolean(brand))),
  ].sort((a, b) => a.localeCompare(b));
  const matchingProducts = products.filter(
    (p) =>
      (!searchTerm || `${p.name} ${p.brand || ""} ${p.category_name || ""}`.toLowerCase().includes(searchTerm)) &&
      (!brandFilter || p.brand === brandFilter) &&
      (!categoryFilter || p.category_slug === categoryFilter)
  );
  const displayProducts = [...matchingProducts]
    .sort((a, b) =>
      sortBy === "price-low"
        ? Number(a.price) - Number(b.price)
        : sortBy === "price-high"
          ? Number(b.price) - Number(a.price)
          : sortBy === "brand"
            ? (a.brand || "").localeCompare(b.brand || "") || a.name.localeCompare(b.name)
            : sortBy === "brand-desc"
              ? (b.brand || "").localeCompare(a.brand || "") || b.name.localeCompare(a.name)
              : 0
    )
    .slice(0, 48);
  const featured = bestSellers;
  const chunk = <T,>(items: T[], size: number): T[][] => {
    const pages: T[][] = [];
    for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
    return pages;
  };
  const categoryPages = chunk(categories, 5);
  const featuredPages = chunk(featured, 4);
  const collectionPages = chunk(displayProducts, 4);

  const productCard = (product: Product) => (
    <article className="product-card" key={product.id}>
      <a className="product-link" href={`/product?slug=${encodeURIComponent(product.slug)}`}>
        <div className="product-visual">
          {product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" /> : <WatchMark />}
          <span className={product.stock_quantity > 0 ? "stock-in" : "stock-out"}>
            {product.stock_quantity > 0 ? "In stock" : "Out of stock"}
          </span>
        </div>
        <div className="product-meta">
          <span>{product.category_name || "Watches"}</span>
          {product.stock_quantity > 0 && product.stock_quantity <= 5 && <em>Low stock</em>}
        </div>
        <h3>{product.name}</h3>
        <div className="price-line">
          <strong>{money(product.price)}</strong>
          {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
            <del>{money(product.compare_at_price)}</del>
          )}
        </div>
      </a>
      <button
        className={`product-wishlist${wishlistIds.includes(product.id) ? " selected" : ""}`}
        aria-label={wishlistIds.includes(product.id) ? "Remove from wishlist" : "Add to wishlist"}
        title={wishlistIds.includes(product.id) ? "Remove from wishlist" : "Add to wishlist"}
        onClick={() => saveWishlist(product)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" />
        </svg>
      </button>
      <button
        className="add-button"
        disabled={product.stock_quantity <= 0}
        onClick={() => addProduct(product)}
      >
        {product.stock_quantity > 0 ? "ADD TO BAG" : "SOLD OUT"}
        <span>＋</span>
      </button>
    </article>
  );

  return (
    <main id="top">
      <StorefrontHeader
        activeNav="home"
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onSearchSubmit={() => document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" })}
        wishlistCountOverride={wishlistIds.length}
        cartCountOverride={cartCount}
      />

      <section
        className={`hero${hero?.image_url ? " has-image" : ""}`}
        style={
          hero?.image_url
            ? {
                backgroundImage: `linear-gradient(90deg,rgba(29,25,20,.86),rgba(33,28,22,.42) 70%),url("${hero.image_url.replaceAll('"', "%22")}")`,
              }
            : undefined
        }
      >
        <div className="hero-copy">
          <p className="eyebrow">{hero?.eyebrow || "A QUIETER KIND OF LUXURY"}</p>
          <h1>{hero?.title || "Time, considered."}</h1>
          <p className="hero-description">
            {hero?.body ||
              "Discover watches chosen for the moments that matter, and all the ordinary moments in between."}
          </p>
          <a className="button button-gold" href={hero?.button_url || "#collection"}>
            {hero?.button_label || "Explore the collection"}
            <span>→</span>
          </a>
        </div>
        <div className="hero-note">
          <span>{String(activeBannerIndex + 1).padStart(2, "0")}</span> A considered collection <i />
        </div>
      </section>

      <section className="trust-row" aria-label="Store benefits">
        <div>
          <span className="trust-icon">◇</span>
          <span>
            <strong>Carefully selected</strong>
            <small>Thoughtful style, every time</small>
          </span>
        </div>
        <div>
          <span className="trust-icon">⌂</span>
          <span>
            <strong>Personal service</strong>
            <small>Here to help before and after</small>
          </span>
        </div>
        <div>
          <span className="trust-icon">↗</span>
          <span>
            <strong>Secure ordering</strong>
            <small>Simple, transparent checkout</small>
          </span>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="section categories-section" id="categories">
          <div className="section-heading">
            <p className="eyebrow">SHOP BY CATEGORY</p>
            <h2>Find your everyday favourite</h2>
          </div>
          <div className="category-carousel">
            {categories.length > 5 && (
              <button
                type="button"
                className="carousel-arrow previous"
                aria-label="Previous categories"
                title="Previous five categories"
                disabled={categoryPage === 0}
                onClick={() => setCategoryPage((page) => Math.max(0, page - 1))}
              >
                ‹
              </button>
            )}
            <div className="carousel-viewport">
              <div className="carousel-track" style={{ transform: `translateX(-${categoryPage * 100}%)` }}>
                {categoryPages.map((pageItems, pageIdx) => (
                  <div key={`cat-page-${pageIdx}`} className="carousel-slide-page category-grid category-grid-five">
                    {pageItems.map((category) => (
                      <button
                        type="button"
                        className={`category-card${categoryFilter === category.slug ? " chosen" : ""}`}
                        key={category.id}
                        onClick={() => {
                          setCategoryFilter((prev) => (prev === category.slug ? "" : category.slug));
                          document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        <span className="category-image">
                          {category.image_url ? <img src={category.image_url} alt="" loading="lazy" /> : <WatchMark />}
                        </span>
                        <strong>{category.name}</strong>
                        <small>
                          {category.product_count} {category.product_count === 1 ? "watch" : "watches"}
                        </small>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            {categories.length > 5 && (
              <button
                type="button"
                className="carousel-arrow next"
                aria-label="Next categories"
                title="Next five categories"
                disabled={categoryPage + 1 >= categoryPages.length}
                onClick={() => setCategoryPage((page) => Math.min(categoryPages.length - 1, page + 1))}
              >
                ›
              </button>
            )}
          </div>
        </section>
      )}

      <section className="section collection-section">
        <div className="section-heading">
          <p className="eyebrow">CUSTOMER FAVOURITES</p>
          <h2>Best sellers</h2>
          <p>Ranked by customer orders. Cancelled and rejected orders are excluded.</p>
        </div>
        {featured.length ? (
          <div className="product-carousel">
            {featured.length > 4 && (
              <button
                type="button"
                className="carousel-arrow previous"
                aria-label="Previous best sellers"
                title="Previous four products"
                disabled={bestSellerPage === 0}
                onClick={() => setBestSellerPage((page) => Math.max(0, page - 1))}
              >
                ‹
              </button>
            )}
            <div className="carousel-viewport">
              <div className="carousel-track" style={{ transform: `translateX(-${bestSellerPage * 100}%)` }}>
                {featuredPages.map((pageItems, pageIdx) => (
                  <div key={`bs-page-${pageIdx}`} className="carousel-slide-page product-grid">
                    {pageItems.map(productCard)}
                  </div>
                ))}
              </div>
            </div>
            {featured.length > 4 && (
              <button
                type="button"
                className="carousel-arrow next"
                aria-label="Next best sellers"
                title="Next four products"
                disabled={bestSellerPage + 1 >= featuredPages.length}
                onClick={() => setBestSellerPage((page) => Math.min(featuredPages.length - 1, page + 1))}
              >
                ›
              </button>
            )}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">◈</span>
            <h3>Best sellers will appear here</h3>
            <p>Products move up as customer orders come in.</p>
          </div>
        )}
      </section>

      <section className="section collection-section" id="collection">
        <div className="section-heading collection-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>Watches for every moment</h2>
            <p>Considered design. Everyday comfort. Lasting character.</p>
          </div>
          <div className="collection-controls">
            {categories.length > 0 && (
              <label>
                Category
                <select
                  title="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Sort by
              <select title="Sort products" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="brand">Brand: A to Z</option>
                <option value="brand-desc">Brand: Z to A</option>
              </select>
            </label>
            {brands.length > 0 && (
              <label>
                Brand
                <select title="Filter by brand" value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
                  <option value="">All brands</option>
                  {brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {displayProducts.length ? (
          <div className="product-carousel">
            {displayProducts.length > 4 && (
              <button
                type="button"
                className="carousel-arrow previous"
                aria-label="Previous watches"
                title="Previous four products"
                disabled={collectionPage === 0}
                onClick={() => setCollectionPage((page) => Math.max(0, page - 1))}
              >
                ‹
              </button>
            )}
            <div className="carousel-viewport">
              <div className="carousel-track" style={{ transform: `translateX(-${collectionPage * 100}%)` }}>
                {collectionPages.map((pageItems, pageIdx) => (
                  <div key={`col-page-${pageIdx}`} className="carousel-slide-page product-grid">
                    {pageItems.map(productCard)}
                  </div>
                ))}
              </div>
            </div>
            {displayProducts.length > 4 && (
              <button
                type="button"
                className="carousel-arrow next"
                aria-label="Next watches"
                title="Next four products"
                disabled={collectionPage + 1 >= collectionPages.length}
                onClick={() => setCollectionPage((page) => Math.min(collectionPages.length - 1, page + 1))}
              >
                ›
              </button>
            )}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">◈</span>
            <h3>{products.length ? "No watches match these filters" : "A new collection is on its way"}</h3>
            <p>{products.length ? "Try another brand, category, or search term." : "Please check back soon."}</p>
            {(brandFilter || searchTerm || categoryFilter) && (
              <button
                className="text-link"
                onClick={() => {
                  setBrandFilter("");
                  setSearchTerm("");
                  setCategoryFilter("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>

      <section className="story-strip" id="about">
        <div className="story-mark">◈</div>
        <div>
          <p className="eyebrow">A CONSIDERED COLLECTION</p>
          <h2>{storyTitle}</h2>
          <p>{storyBody}</p>
        </div>
        <a className="button button-outline" href="#collection">
          Discover our watches <span>→</span>
        </a>
      </section>

      <StorefrontFooter socialLinks={socialLinks} />

      {toast && (
        <div className="store-toast" role="status">
          {toast}
        </div>
      )}

      {signupOpen && (
        <div className="signup-backdrop" role="presentation">
          <section className="signup-modal" role="dialog" aria-modal="true" aria-labelledby="signup-title">
            <button className="signup-close" onClick={dismissSignup} aria-label="Close">
              ×
            </button>
            <p className="eyebrow">A NOTE FROM THE STORE</p>
            <h2 id="signup-title">Make time for an account</h2>
            <p>Create an account to keep track of your orders and make your next visit easier.</p>
            {signupError && (
              <div className="account-error" role="alert">
                {signupError}
              </div>
            )}
            <form className="account-form" onSubmit={register}>
              <label className="required-field">
                Full name
                <input
                  required
                  maxLength={160}
                  autoComplete="name"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                />
              </label>
              <label className="required-field">
                Email address
                <input
                  required
                  type="email"
                  pattern=".+@gmail\.com"
                  title="Use an @gmail.com address"
                  placeholder="you@gmail.com"
                  maxLength={254}
                  autoComplete="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                />
              </label>
              <label className="required-field">
                Password
                <span className="password-field">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "◉" : "◎"}
                  </button>
                </span>
              </label>
              <div className="signup-actions">
                <button className="button button-gold" disabled={signupBusy}>
                  {signupBusy ? "Please wait…" : "Create account"}
                </button>
                <button type="button" className="signup-skip" onClick={dismissSignup}>
                  Skip for now
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
