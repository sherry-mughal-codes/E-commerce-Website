"use client";

import { useEffect, useRef, useState } from "react";
import { StoreLogo, StoreName } from "@/components/store-settings";
import { apiUrl } from "@/lib/api";
import { readCart } from "@/lib/cart";
import { whatsappLink } from "@/lib/whatsapp";
import { clearWishlist, readWishlist } from "@/lib/wishlist";

type AdminSession = { username: string };
type CustomerSession = { name?: string; email?: string };
type SocialLinks = { social_tiktok: string; social_facebook: string; social_instagram: string };
type PaymentAccount = { id: number; label: string; whatsapp_number: string | null };

function SocialIcon({ network }: { network: "tiktok" | "facebook" | "instagram" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {network === "tiktok" ? (
        <path d="M19.7 7.2a6.6 6.6 0 0 1-4.1-1.5v8.1a5.7 5.7 0 1 1-5-5.7v3.1a2.7 2.7 0 1 0 2 2.6V2.5h3a3.7 3.7 0 0 0 4.1 3.7z" />
      ) : network === "facebook" ? (
        <path d="M13.7 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6a20 20 0 0 0-2.4-.1c-2.4 0-4.1 1.5-4.1 4.2v2.2H7.8V13h2.7v8z" />
      ) : (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="17.5" cy="6.5" r="1.2" />
        </>
      )}
    </svg>
  );
}

export function StorefrontHeader({
  activeNav = "home",
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  wishlistCountOverride,
  cartCountOverride,
}: {
  activeNav?: "home" | "categories" | "shop" | "contact" | "none";
  searchTerm?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: () => void;
  wishlistCountOverride?: number;
  cartCountOverride?: number;
}) {
  const [announcement, setAnnouncement] = useState("A considered collection, chosen for everyday.");
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [customer, setCustomer] = useState<CustomerSession | null>(null);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [localSearch, setLocalSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const [navElevated, setNavElevated] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    fetch(apiUrl("site-settings"), { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data?.announcement) setAnnouncement(r.data.announcement);
      })
      .catch(() => {});

    fetch(apiUrl("admin/auth/session"), { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((r) => setAdmin(r.data || null))
      .catch(() => setAdmin(null));

    fetch(apiUrl("auth/customer/session"), { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        const s = r.data || null;
        setCustomer(s);
        if (!s) clearWishlist();
        setWishlistCount(s ? readWishlist().length : 0);
      })
      .catch(() => {
        setCustomer(null);
        setWishlistCount(0);
      });

    const syncCart = () => setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    syncCart();
    window.addEventListener("store-cart-updated", syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener("store-cart-updated", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  useEffect(() => {
    const syncWishlist = () => setWishlistCount(customer ? readWishlist().length : 0);
    window.addEventListener("store-wishlist-updated", syncWishlist);
    window.addEventListener("storage", syncWishlist);
    return () => {
      window.removeEventListener("store-wishlist-updated", syncWishlist);
      window.removeEventListener("storage", syncWishlist);
    };
  }, [customer]);

  useEffect(() => {
    if (!menuOpen) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  // Smart scroll-up sticky navbar: hide when scrolling down, reveal as soon as user scrolls up
  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      setNavElevated(currentY > 44);
      if (currentY <= 110) {
        setNavHidden(false);
      } else if (currentY > lastScrollY.current + 6) {
        setNavHidden(true);
      } else if (currentY < lastScrollY.current - 4) {
        setNavHidden(false);
      }
      lastScrollY.current = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const effectiveCartCount = cartCountOverride ?? cartCount;
  const effectiveWishlistCount = wishlistCountOverride ?? wishlistCount;
  const effectiveSearch = searchTerm !== undefined ? searchTerm : localSearch;

  const handleSearchInput = (value: string) => {
    if (onSearchChange) onSearchChange(value);
    else setLocalSearch(value);
  };

  const handleSearchKeyDown = (key: string) => {
    if (key !== "Enter") return;
    if (onSearchSubmit) {
      onSearchSubmit();
    } else {
      const q = effectiveSearch.trim();
      window.location.assign(q ? `/?q=${encodeURIComponent(q)}#collection` : "/#collection");
    }
  };

  const announcementLines = (announcement || "A considered collection, chosen for everyday.")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const tickerItems = [...announcementLines, ...announcementLines];

  return (
    <>
      <div className="announcement" aria-label="Store announcements">
        <div className="announcement-track">
          {tickerItems.map((line, index) => (
            <span key={`${index}-${line}`} aria-hidden={index >= announcementLines.length}>
              {line}
            </span>
          ))}
        </div>
      </div>

      <div className={`site-header-wrap${navHidden ? " is-hidden" : ""}${navElevated ? " is-elevated" : ""}`}>
        <header className="site-header">
          <a className="brand" href="/#top" title="Store home" aria-label="Store home">
            <StoreLogo />
            <span>
              <StoreName />
            </span>
          </a>

          <nav className="main-nav" aria-label="Main navigation">
            <a className={activeNav === "home" ? "active" : undefined} href="/#top" title="Go to the homepage">
              Home
            </a>
            <a
              className={activeNav === "categories" ? "active" : undefined}
              href="/#categories"
              title="Browse watch categories"
            >
              Categories
            </a>
            <a className={activeNav === "shop" ? "active" : undefined} href="/#collection" title="Browse all watches">
              Shop
            </a>
            <a className={activeNav === "contact" ? "active" : undefined} href="/contact" title="Contact the store">
              Contact
            </a>
            {admin && (
              <a href="/admin" title="Open store management">
                Manage store
              </a>
            )}
          </nav>

          <div className="header-actions">
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input
                aria-label="Search products"
                title="Search products by name or brand"
                placeholder="Search"
                value={effectiveSearch}
                onChange={(e) => handleSearchInput(e.target.value.trimStart().toLowerCase())}
                onKeyDown={(e) => handleSearchKeyDown(e.key)}
              />
            </label>
            <a className="icon-link account" title="Sign in or view your account" aria-label="Account" href="/account/login">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="7" r="4" />
                <path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
              </svg>
            </a>
            <a
              className="icon-link wishlist"
              title="View your wishlist"
              aria-label={`Wishlist, ${effectiveWishlistCount} items`}
              href="/wishlist"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" />
              </svg>
              {effectiveWishlistCount > 0 && <span>{effectiveWishlistCount}</span>}
            </a>
            <a
              className="icon-link cart"
              title="Open your shopping bag"
              aria-label={`Shopping bag, ${effectiveCartCount} items`}
              href="/cart"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              <span>{effectiveCartCount}</span>
            </a>
            <button
              className="mobile-menu"
              type="button"
              title="Open navigation menu"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              ☰
            </button>
          </div>
        </header>
      </div>

      {menuOpen && (
        <>
          <button className="mobile-nav-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <nav className="mobile-drawer" aria-label="Mobile navigation">
            <button className="drawer-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
              ×
            </button>
            <a className="drawer-brand" href="/#top" onClick={() => setMenuOpen(false)}>
              <StoreName />
            </a>
            <a href="/#categories" onClick={() => setMenuOpen(false)}>
              Categories
            </a>
            <a href="/#collection" onClick={() => setMenuOpen(false)}>
              Shop all watches
            </a>
            <a href="/account/login" onClick={() => setMenuOpen(false)}>
              {customer ? "Your account" : "Sign in / Register"}
            </a>
            <a href="/wishlist" onClick={() => setMenuOpen(false)}>
              Wishlist ({effectiveWishlistCount})
            </a>
            {admin && (
              <a href="/admin" onClick={() => setMenuOpen(false)}>
                Manage store
              </a>
            )}
            <a href="/cart" onClick={() => setMenuOpen(false)}>
              Shopping bag ({effectiveCartCount})
            </a>
            <a href="/contact" onClick={() => setMenuOpen(false)}>
              Contact
            </a>
          </nav>
        </>
      )}

      <FloatingWidgets cartCount={effectiveCartCount} />
    </>
  );
}

export function FloatingWidgets({ cartCount: propCartCount }: { cartCount?: number }) {
  const [cartCount, setCartCount] = useState(0);
  const [whatsAppNumber, setWhatsAppNumber] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setCartCount(readCart().reduce((n, item) => n + item.quantity, 0));
    sync();
    window.addEventListener("store-cart-updated", sync);
    window.addEventListener("storage", sync);

    fetch(apiUrl("site-settings"), { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        const settingWa = r.data?.contact_whatsapp?.trim();
        if (settingWa) {
          setWhatsAppNumber(settingWa);
          return;
        }
        return fetch(apiUrl("payment-accounts"))
          .then((res) => res.json())
          .then((res) => {
            const list = (res.data || []) as PaymentAccount[];
            const withWa = list.find((a) => a.whatsapp_number && a.whatsapp_number.trim() !== "");
            if (withWa?.whatsapp_number) setWhatsAppNumber(withWa.whatsapp_number);
          });
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("store-cart-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const count = propCartCount ?? cartCount;
  const waHref = whatsAppNumber
    ? whatsappLink(whatsAppNumber, "Hello! I would like to inquire about your watches.")
    : "";

  return (
    <>
      {count > 0 && (
        <a
          href="/cart"
          className="floating-bag-btn"
          title={`View shopping bag (${count} ${count === 1 ? "item" : "items"})`}
          aria-label={`Shopping bag, ${count} items`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span className="floating-bag-count">{count}</span>
        </a>
      )}

      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-whatsapp-btn"
          title="Chat with us on WhatsApp"
          aria-label="Chat with us on WhatsApp"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 3C8.82 3 3 8.82 3 16c0 2.31.61 4.56 1.77 6.54L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.62c-2.04 0-4.03-.55-5.77-1.59l-.41-.25-3.95 1.03 1.05-3.85-.27-.4A10.56 10.56 0 0 1 5.38 16C5.38 10.14 10.14 5.38 16 5.38S26.62 10.14 26.62 16 21.86 26.62 16 26.62zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.58-.94-.84-1.58-1.88-1.76-2.2-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.65s1.14 3.08 1.3 3.29c.16.21 2.24 3.42 5.42 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .12.61-.09 1.88-.77 2.14-1.51.26-.74.26-1.38.18-1.51-.08-.13-.29-.21-.61-.37z" />
          </svg>
        </a>
      )}
    </>
  );
}

export function StorefrontFooter({ socialLinks: propSocialLinks }: { socialLinks?: SocialLinks }) {
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(
    propSocialLinks || { social_tiktok: "", social_facebook: "", social_instagram: "" }
  );

  useEffect(() => {
    if (propSocialLinks) {
      setSocialLinks(propSocialLinks);
      return;
    }
    fetch(apiUrl("site-settings"), { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data) {
          setSocialLinks({
            social_tiktok: r.data.social_tiktok || "",
            social_facebook: r.data.social_facebook || "",
            social_instagram: r.data.social_instagram || "",
          });
        }
      })
      .catch(() => {});
  }, [propSocialLinks]);

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <a className="brand" href="/#top" title="Back to the homepage">
            <StoreLogo />
            <span>
              <StoreName />
            </span>
          </a>
          <p>A considered collection of watches for every moment.</p>
        </div>
        <nav className="footer-links">
          <strong>Explore</strong>
          <a href="/#categories" title="Browse categories">
            Categories
          </a>
          <a href="/#collection" title="Browse watches">
            Shop watches
          </a>
          <a href="/#about" title="Our story">
            Our story
          </a>
        </nav>
        <nav className="footer-links">
          <strong>Help &amp; information</strong>
          <a href="/contact" title="Contact the store">
            Contact
          </a>
          <a href="/shipping" title="Shipping and delivery information">
            Shipping &amp; delivery
          </a>
          <a href="/privacy" title="Privacy information">
            Privacy policy
          </a>
        </nav>
        <div className="footer-news">
          <strong>Need a hand?</strong>
          <p>Questions about a watch, payment, or delivery? We are happy to help.</p>
          <a className="text-link" href="/contact" title="Contact the store">
            Contact the store →
          </a>
          <div className="social-links" aria-label="Social media">
            {socialLinks.social_tiktok && (
              <a
                href={socialLinks.social_tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                title="Follow us on TikTok"
              >
                <SocialIcon network="tiktok" />
              </a>
            )}
            {socialLinks.social_facebook && (
              <a
                href={socialLinks.social_facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Follow us on Facebook"
              >
                <SocialIcon network="facebook" />
              </a>
            )}
            {socialLinks.social_instagram && (
              <a
                href={socialLinks.social_instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Follow us on Instagram"
              >
                <SocialIcon network="instagram" />
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} <StoreName />
        </span>
        <span className="footer-credit">
          <a
            href={whatsappLink("03056064849", "Hello Shehryar, I am reaching out from the watch store website.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Designed and developed by Shehryar Ahmad
          </a>
        </span>
      </div>
    </footer>
  );
}
