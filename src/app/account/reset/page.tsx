"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { StoreName } from "@/components/store-settings";
import "../account.css";
export default function ResetPasswordPage() {
  const [token, setToken] = useState(""); const [password, setPassword] = useState(""); const [notice, setNotice] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { setToken(new URLSearchParams(window.location.search).get("token") || ""); }, []);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(""); setNotice(""); try { const response = await fetch(apiUrl("auth/customer/password-reset/complete"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Please request another link."); setNotice(result.data); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  return <main className="account-page"><header className="checkout-header"><a href="/" className="checkout-brand">◈ <StoreName /></a></header><section className="account-card"><p className="account-eyebrow">Account recovery</p><h1>Choose a new password</h1><p>Use at least 8 characters. Reset links expire after one hour.</p>{notice && <div className="account-success">{notice}</div>}{error && <div className="account-error">{error}</div>}{!notice && <form className="account-form" onSubmit={submit}><label>New password<input required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label><button className="checkout-primary" disabled={busy || !token}>{busy ? "Updating…" : "Update password"}</button></form>}<a className="checkout-back account-return" href="/account/login">Go to sign in</a></section></main>;
}
