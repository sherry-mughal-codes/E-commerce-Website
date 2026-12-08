"use client";

import { useState } from "react";
import { StoreName } from "@/components/store-settings";

export function StorefrontNav() {
  const [open, setOpen] = useState(false);
  return <>
    <header className="site-header account-site-header"><a className="brand" href="/" title="Store home"><span className="brand-symbol">◈</span><span><StoreName /></span></a><nav className="main-nav" aria-label="Main navigation"><a href="/#top">Home</a><a href="/#collection">Shop</a><a href="/#categories">Categories</a><a href="/contact">Contact</a></nav><div className="header-actions"><a className="icon-link account" href="/account/login" title="Your account" aria-label="Your account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg></a><a className="icon-link wishlist" href="/wishlist" title="Your wishlist" aria-label="Your wishlist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/></svg></a><a className="icon-link cart" href="/cart" title="Shopping bag" aria-label="Shopping bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2"/></svg></a><button className="mobile-menu" type="button" title="Open navigation" aria-label="Open navigation" onClick={() => setOpen(!open)}>☰</button></div></header>
    {open && <nav className="account-mobile-nav" aria-label="Mobile navigation"><a href="/#collection">Shop watches</a><a href="/#categories">Categories</a><a href="/account/login">Your account</a><a href="/wishlist">Wishlist</a><a href="/cart">Shopping bag</a><a href="/contact">Contact</a></nav>}
  </>;
}
