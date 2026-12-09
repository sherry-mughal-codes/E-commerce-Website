"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { readWishlist, toggleWishlist } from "@/lib/wishlist";
import { addToCart } from "@/lib/cart";
import { StorefrontFooter, StorefrontHeader } from "@/components/storefront-chrome";

type Product = { id: number; name: string; slug: string; price: string; stock_quantity: number; image_url: string | null; category_name: string };

export default function WishlistPage() {
  const [ids, setIds] = useState<number[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    fetch(apiUrl("auth/customer/session"), { credentials: "include" })
      .then((r) => r.json())
      .then((r) => {
        if (r.data) {
          setSignedIn(true);
          setIds(readWishlist());
          return fetch(apiUrl("products"))
            .then((response) => response.json())
            .then((productsResult) => setProducts(productsResult.data || []));
        }
        setSignedIn(false);
      })
      .catch(() => setSignedIn(false));
  }, []);

  const saved = products.filter((p) => ids.includes(p.id));

  return (
    <main className="wishlist-page">
      <StorefrontHeader activeNav="none" />
      <section className="wishlist-content">
        <p className="eyebrow">SAVED FOR LATER</p>
        <h1>Your wishlist</h1>
        {signedIn === null ? (
          <p>Checking your account…</p>
        ) : !signedIn ? (
          <div className="empty-state">
            <span className="empty-icon">♡</span>
            <h3>Sign in to use your wishlist</h3>
            <p>Your saved watches are available with your account.</p>
            <a className="button button-gold" href="/account/login?next=%2Fwishlist">
              Sign in
            </a>
          </div>
        ) : saved.length ? (
          <div className="product-grid">
            {saved.map((product) => (
              <article className="product-card" key={product.id}>
                <a className="product-link" href={`/product?slug=${encodeURIComponent(product.slug)}`}>
                  <div className="product-visual">
                    {product.image_url ? <img src={product.image_url} alt={product.name} /> : <span>◈</span>}
                    <span className={product.stock_quantity > 0 ? "stock-in" : "stock-out"}>
                      {product.stock_quantity > 0 ? "In stock" : "Out of stock"}
                    </span>
                  </div>
                  <div className="product-meta">{product.category_name || "Watches"}</div>
                  <h3>{product.name}</h3>
                  <div className="price-line">
                    <strong>PKR {Number(product.price).toLocaleString("en-PK")}</strong>
                  </div>
                </a>
                <div className="wishlist-actions">
                  <button
                    className="add-button"
                    disabled={product.stock_quantity <= 0}
                    onClick={() => addToCart(product.id)}
                  >
                    {product.stock_quantity > 0 ? "ADD TO BAG" : "SOLD OUT"}
                    <span>＋</span>
                  </button>
                  <button className="wishlist-remove" onClick={() => setIds(toggleWishlist(product.id))}>
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">♡</span>
            <h3>Your wishlist is waiting</h3>
            <p>Save the watches you love and find them here.</p>
            <a className="button button-outline" href="/#collection">
              Explore watches →
            </a>
          </div>
        )}
      </section>
      <StorefrontFooter />
    </main>
  );
}
