"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { whatsappLink } from "@/lib/whatsapp";
import "../site-info.css";
type Account = { id: number; label: string; whatsapp_number: string | null };
export default function ContactPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => { fetch(apiUrl("payment-accounts")).then((r) => r.json()).then((r) => setAccounts(r.data || [])).catch(() => {}); }, []);
  return <main className="info-page"><header><a href="/">← Back to the store</a></header><article><p className="info-eyebrow">We’re here to help</p><h1>Contact the store</h1><p>Need help choosing a watch, checking an order, or sorting out a delivery? Start a WhatsApp chat and add your name or order number to the message.</p>{accounts.filter((a) => a.whatsapp_number).map((account) => <a className="info-action" key={account.id} href={whatsappLink(account.whatsapp_number, `Hello, I need help about ${account.label}.\nName: \nOrder number (if applicable): \nMessage: `)} target="_blank" rel="noreferrer">Message us on WhatsApp · {account.label} ↗</a>)}{!accounts.some((a) => a.whatsapp_number) && <p className="info-note">The store’s support contact will be listed here soon.</p>}<a className="info-link" href="/account/login">View your account and orders</a></article></main>;
}
