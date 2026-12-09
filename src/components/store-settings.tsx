"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";

const StoreNameContext = createContext("");
const StoreLogoContext = createContext<{ url: string; ready: boolean }>({ url: "", ready: false });

const LOGO_CACHE_KEY = "store-logo-url-cache";
const NAME_CACHE_KEY = "store-name-cache";

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoReady, setLogoReady] = useState(false);

  useEffect(() => {
    try {
      const cachedName = localStorage.getItem(NAME_CACHE_KEY);
      if (cachedName) setName(cachedName);
      const cachedLogo = localStorage.getItem(LOGO_CACHE_KEY);
      if (cachedLogo !== null) {
        setLogoUrl(cachedLogo);
        setLogoReady(true);
      }
    } catch {}

    const fetchSettings = () => {
      fetch(apiUrl("site-settings"), { credentials: "include", cache: "no-store" })
        .then((r) => r.json())
        .then((r) => {
          const value = r.data?.store_name?.trim() || "";
          const nextLogo = r.data?.store_logo_url?.trim() || "";
          if (value) setName(value);
          setLogoUrl(nextLogo);
          setLogoReady(true);
          try {
            if (value) localStorage.setItem(NAME_CACHE_KEY, value);
            localStorage.setItem(LOGO_CACHE_KEY, nextLogo);
          } catch {}
        })
        .catch(() => setLogoReady(true));
    };

    const onNameChanged = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) {
        setName(detail);
        try { localStorage.setItem(NAME_CACHE_KEY, detail); } catch {}
      } else {
        fetchSettings();
      }
    };

    const onSettingsChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ store_name?: string; store_logo_url?: string }>).detail;
      if (detail?.store_name) {
        setName(detail.store_name);
        try { localStorage.setItem(NAME_CACHE_KEY, detail.store_name); } catch {}
      }
      if (detail && "store_logo_url" in detail) {
        const nextLogo = detail.store_logo_url?.trim() || "";
        setLogoUrl(nextLogo);
        setLogoReady(true);
        try { localStorage.setItem(LOGO_CACHE_KEY, nextLogo); } catch {}
      }
    };

    fetchSettings();
    window.addEventListener("store-name-updated", onNameChanged);
    window.addEventListener("store-settings-updated", onSettingsChanged);
    return () => {
      window.removeEventListener("store-name-updated", onNameChanged);
      window.removeEventListener("store-settings-updated", onSettingsChanged);
    };
  }, []);

  useEffect(() => {
    document.title = name ? `${name} | Watches for every moment` : "Watches for every moment";
  }, [name]);

  useEffect(() => {
    if (!logoReady) return;
    const href = logoUrl || "/icon.svg";
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.removeAttribute("type");
    link.href = href;
  }, [logoUrl, logoReady]);

  return (
    <StoreNameContext.Provider value={name}>
      <StoreLogoContext.Provider value={{ url: logoUrl, ready: logoReady }}>{children}</StoreLogoContext.Provider>
    </StoreNameContext.Provider>
  );
}

export function StoreName() {
  const name = useContext(StoreNameContext);
  return <span aria-label={name || "Store name loading"}>{name}</span>;
}

export function StoreLogo() {
  const { url, ready } = useContext(StoreLogoContext);
  if (!ready) {
    return <span className="brand-logo-svg brand-logo-placeholder" aria-hidden="true" />;
  }
  if (url) {
    return <img className="brand-logo-svg brand-logo-img" src={url} alt="" />;
  }
  return (
    <svg className="brand-logo-svg" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="8" fill="#e07a16" />
      <path d="M18 6 30 18 18 30 6 18Z" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="18" cy="18" r="4.2" fill="#ffffff" />
    </svg>
  );
}
