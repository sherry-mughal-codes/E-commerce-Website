"use client";

import { useEffect, useState } from "react";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";
import { apiUrl } from "@/lib/api";
import "../site-info.css";

const fallbackTitle = "Shipping & delivery";
const fallbackBody =
  "Orders are currently prepared and dispatched by the store owner. At checkout, you’ll see the delivery fee currently set by the store.\n\nAfter you place an order:\n1. Choose a payment method at checkout.\n2. Transfer the order total (or advance amount) and send a payment screenshot to the account’s WhatsApp number, or pay on delivery for COD orders.\n3. The store owner checks payment, prepares your order, and shares courier or tracking details when available.\n\nDelivery timing and coverage can vary by destination.";

export default function ShippingPage() {
  const [currency, setCurrency] = useState("PKR");
  const [fee, setFee] = useState(0);
  const [title, setTitle] = useState(fallbackTitle);
  const [body, setBody] = useState(fallbackBody);

  useEffect(() => {
    fetch(apiUrl("site-settings"))
      .then((r) => r.json())
      .then((r) => {
        setCurrency(r.data?.currency || "PKR");
        setFee(Number(r.data?.shipping_fee || 0));
        if (r.data?.shipping_title) setTitle(r.data.shipping_title);
        if (r.data?.shipping_body) setBody(r.data.shipping_body);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="info-page">
      <StorefrontHeader activeNav="none" />
      <article>
        <p className="info-eyebrow">Delivery, made clear</p>
        <h1>{title}</h1>
        <p className="editable-page-copy">{body}</p>
        <div className="info-fee">
          <span>Current delivery fee</span>
          <strong>{fee ? `${currency} ${fee.toLocaleString()}` : "Free"}</strong>
        </div>
        <a className="info-action" href="/contact">
          Contact the store
        </a>
      </article>
      <StorefrontFooter />
    </main>
  );
}
