"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Save, X } from "lucide-react";
import { adminBusinessesService } from "../services/admin-businesses.service";
import type { AdminBusinessCategory } from "../types/admin-businesses.types";

const token = () => typeof window === "undefined" ? "" : localStorage.getItem("tge.accessToken") || sessionStorage.getItem("tge.accessToken") || "";

export function AdminBusinessCategoryManager({ onChanged }: { onChanged: () => void }) {
  const [categories, setCategories] = useState<AdminBusinessCategory[]>([]);
  const [name, setName] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void adminBusinessesService.categories(token(), controller.signal).then(setCategories).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Business categories could not be loaded.");
    });
    return () => controller.abort();
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const saved = editingId
        ? await adminBusinessesService.updateCategory(token(), editingId, value, nameFr.trim() || null)
        : await adminBusinessesService.createCategory(token(), value, nameFr.trim() || null);
      setCategories((current) => editingId ? current.map((category) => category.id === saved.id ? saved : category).sort((a, b) => a.name.localeCompare(b.name)) : [...current, saved].sort((a, b) => a.name.localeCompare(b.name)));
      onChanged();
      setMessage(editingId ? "Category updated." : "Category added.");
      setEditingId(null); setName(""); setNameFr("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The category could not be saved."); }
    finally { setBusy(false); }
  }

  function edit(category: AdminBusinessCategory) { setEditingId(category.id); setName(category.name); setNameFr(category.nameFr ?? ""); setMessage(""); setError(""); }

  return <section aria-labelledby="business-categories-title" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="business-categories-title" className="font-bold text-slate-950">Business Categories</h2><p className="mt-1 text-sm text-slate-600">Add or update the categories available on business listings.</p></div>
      <span className="text-xs text-slate-500">{categories.length} categories</span>
    </header>
    {error && <p role="alert" className="mt-3 rounded-md bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {message && <p role="status" className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    <form onSubmit={(event) => void save(event)} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor="business-category-name">Category name</label>
      <input id="business-category-name" required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} placeholder="English category name" className="min-h-10 flex-1 rounded-md border border-slate-300 px-3 text-sm"/><input aria-label="French category name" maxLength={150} value={nameFr} onChange={(event) => setNameFr(event.target.value)} placeholder="French category name" className="min-h-10 flex-1 rounded-md border border-slate-300 px-3 text-sm"/>
      <button type="submit" disabled={busy || !name.trim()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50">{editingId ? <Save size={16}/> : <Plus size={16}/>}{busy ? "Saving…" : editingId ? "Save category" : "Add category"}</button>
      {editingId && <button type="button" onClick={() => { setEditingId(null); setName(""); setNameFr(""); setError(""); }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-semibold"><X size={16}/>Cancel</button>}
    </form>
    {categories.length > 0 && <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{categories.map((category) => <li key={category.id} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-slate-200 px-3 text-sm"><span className="min-w-0 truncate">{category.name}<span className="block text-xs text-slate-500">{category.nameFr || "French name not provided"}</span></span><button type="button" onClick={() => edit(category)} aria-label={`Edit ${category.name}`} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded px-2 font-semibold text-emerald-800 hover:bg-emerald-50"><Pencil size={14}/>Edit</button></li>)}</ul>}
  </section>;
}
