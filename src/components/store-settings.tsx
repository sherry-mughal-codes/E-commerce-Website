"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";

const StoreNameContext = createContext("");

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState("");
  useEffect(() => {
    const update = (next?: string) => {
      if (next) setName(next);
      else fetch(apiUrl("site-settings"), { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((r) => {
        const value = r.data?.store_name?.trim();
        if (value) setName(value);
      }).catch(() => {});
    };
    const changed = (event: Event) => update((event as CustomEvent<string>).detail);
    update();
    window.addEventListener("store-name-updated", changed);
    return () => window.removeEventListener("store-name-updated", changed);
  }, []);
  useEffect(() => { document.title = `${name} | Watches for every moment`; }, [name]);
  return <StoreNameContext.Provider value={name}>{children}</StoreNameContext.Provider>;
}

export function StoreName() {
  const name = useContext(StoreNameContext);
  return <span aria-label={name || "Store name loading"}>{name}</span>;
}
