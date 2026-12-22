"use client";
import { useState } from "react";
import { adminBusinessesService } from "../services/admin-businesses.service";
import type { AdminBusinessDetail, AdminBusinessTrackingEntry } from "../types/admin-businesses.types";
const token = () => typeof window === "undefined" ? "" : localStorage.getItem("tge.accessToken") || sessionStorage.getItem("tge.accessToken") || "";
export function AdminBusinessTrackingPanel({ business, onSaved }: { business: AdminBusinessDetail; onSaved: () => void }) {
  const [entries, setEntries] = useState<AdminBusinessTrackingEntry[]>(business.trackingEntries ?? []);
  const [entryType, setEntryType] = useState<AdminBusinessTrackingEntry["entryType"]>("referral");
  const [details, setDetails] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!details.trim()) return; setBusy(true); setError("");
    try { const entry = await adminBusinessesService.track(token(), business.id, entryType, details.trim()); setEntries((current) => [entry, ...current]); setDetails(""); onSaved(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Tracking entry could not be saved."); } finally { setBusy(false); }
  }
  return <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-bold">Business tracking</h2><p className="mt-1 text-sm text-slate-600">Record referrals, business growth, and outcomes.</p><form onSubmit={(event) => void submit(event)} className="mt-3 grid gap-2"><label className="text-sm font-semibold">Entry type<select value={entryType} onChange={(event) => setEntryType(event.target.value as AdminBusinessTrackingEntry["entryType"])} className="mt-1 min-h-10 w-full rounded border px-2"><option value="referral">Referral</option><option value="growth">Growth</option><option value="outcome">Outcome</option></select></label><label className="text-sm font-semibold">Details<textarea required maxLength={5000} value={details} onChange={(event) => setDetails(event.target.value)} className="mt-1 min-h-20 w-full rounded border p-2"/></label>{error && <p role="alert" className="text-sm text-rose-800">{error}</p>}<button disabled={busy || !details.trim()} className="min-h-10 rounded bg-emerald-700 px-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Add tracking entry"}</button></form><ul className="mt-4 space-y-3">{entries.map((entry) => <li key={entry.id} className="border-t pt-3"><p className="text-xs font-semibold uppercase text-emerald-800">{entry.entryType} · {new Date(entry.createdAt).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap text-sm">{entry.details}</p><p className="mt-1 text-xs text-slate-500">{entry.actorName}</p></li>)}</ul></section>;
}
