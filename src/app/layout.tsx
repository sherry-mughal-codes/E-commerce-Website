import type { Metadata } from "next";
import Script from "next/script";
import { StoreSettingsProvider } from "@/components/store-settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "Watches for every moment",
  description: "Discover a considered collection of watches, selected for everyday wear and special occasions.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><meta name="store-api-base" content={process.env.NEXT_PUBLIC_API_BASE_URL || "/api"} /><script dangerouslySetInnerHTML={{ __html: `(function(){try{var u=localStorage.getItem("store-logo-url-cache");var l=document.createElement("link");l.rel="icon";l.href=u||"/icon.svg";document.head.appendChild(l);}catch(e){}})();` }} /></head><body><StoreSettingsProvider>{children}</StoreSettingsProvider><Script src="/analytics-consent.js" strategy="afterInteractive" /></body></html>;
}
