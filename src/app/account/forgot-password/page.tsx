"use client";

import { FormEvent, useState } from "react";
import { apiUrl } from "@/lib/api";
import { StoreName } from "@/components/store-settings";
import "../account.css";
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(""); const [notice, setNotice] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(""); setNotice(""); try { const response = await fetch(apiUrl("auth/customer/password-reset/request"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Please try again."); setNotice(result.data); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  return <main className="account-page"><header className="checkout-header"><a href="/" className="checkout-brand">◈ <StoreName /></a></header><section className="account-card"><p className="account-eyebrow">Account recovery</p><h1>Reset your password</h1><p>Enter the email linked to your account. We’ll send a one-time reset link if it matches.</p>{notice && <div className="account-success">{notice}</div>}{error && <div className="account-error">{error}</div>}<form className="account-form" onSubmit={submit}><label>Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><button className="checkout-primary" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form><a className="checkout-back account-return" href="/account/login">← Back to sign in</a></section></main>;
}
