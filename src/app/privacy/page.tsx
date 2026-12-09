"use client";

import { useEffect, useState } from "react";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { apiUrl } from "@/lib/api";
import "../site-info.css";

const fallbackTitle = "Privacy policy";
const fallbackBody =
  "We collect the contact and delivery details you provide when placing an order so the store owner can confirm payment, prepare your purchase, and arrange delivery. If you create an account, your email and password hash are used to sign you in and show orders placed while signed in.\n\nPayments are made directly to the bank or wallet account you choose. Payment screenshots are sent to the store through WhatsApp.\n\nFor questions about your information, contact the store using its published support link.";

export default function PrivacyPage() {
  const [title, setTitle] = useState(fallbackTitle);
  const [body, setBody] = useState(fallbackBody);

  useEffect(() => {
    fetch(apiUrl("site-settings"))
      .then((r) => r.json())
      .then((r) => {
        if (r.data?.privacy_title) setTitle(r.data.privacy_title);
        if (r.data?.privacy_body) setBody(r.data.privacy_body);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="info-page">
      <StorefrontHeader activeNav="none" />
      <article>
        <p className="info-eyebrow">Your information</p>
        <h1>{title}</h1>
        <p className="editable-page-copy">{body}</p>
        <a className="info-action" href="/contact">
          Contact the store
        </a>
      </article>
      <StorefrontFooter />
    </main>
  );
}
