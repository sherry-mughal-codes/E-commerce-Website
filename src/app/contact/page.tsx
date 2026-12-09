"use client";

import { useEffect, useState } from "react";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { apiUrl } from "@/lib/api";
import { whatsappLink } from "@/lib/whatsapp";
import "../site-info.css";

type Account = { id: number; label: string; whatsapp_number: string | null };

const fallbackTitle = "Contact the store";
const fallbackBody =
  "Need help choosing a watch, checking an order, or sorting out a delivery? Start a WhatsApp chat and add your name or order number to the message.";

export default function ContactPage() {
  const [contactNumber, setContactNumber] = useState("");
  const [title, setTitle] = useState(fallbackTitle);
  const [body, setBody] = useState(fallbackBody);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(apiUrl("site-settings"), { cache: "no-store" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data?.contact_title) setTitle(r.data.contact_title);
        if (r.data?.contact_body) setBody(r.data.contact_body);
        const settingWa = r.data?.contact_whatsapp?.trim();
        if (settingWa) {
          setContactNumber(settingWa);
          setLoaded(true);
          return;
        }
        return fetch(apiUrl("payment-accounts"))
          .then((res) => res.json())
          .then((res) => {
            const list = (res.data || []) as Account[];
            const withWa = list.find((a) => a.whatsapp_number && a.whatsapp_number.trim() !== "");
            if (withWa?.whatsapp_number) setContactNumber(withWa.whatsapp_number);
          });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const waHref = contactNumber
    ? whatsappLink(
        contactNumber,
        "Hello, I need help with a watch or an order.\nName: \nOrder number (if applicable): \nMessage: "
      )
    : "";

  return (
    <main className="info-page">
      <StorefrontHeader activeNav="contact" />
      <article>
        <p className="info-eyebrow">We’re here to help</p>
        <h1>{title}</h1>
        <p className="editable-page-copy">{body}</p>
        {waHref ? (
          <a className="info-action" href={waHref} target="_blank" rel="noreferrer">
            Message us on WhatsApp ↗
          </a>
        ) : loaded ? (
          <p className="info-note">The store’s WhatsApp contact number will be listed here soon.</p>
        ) : null}
        <a className="info-link" href="/account/login">
          View your account and orders
        </a>
      </article>
      <StorefrontFooter />
    </main>
  );
}
