"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getPublicEntries, type PublicEntryKind, type PublicWebsiteEntry } from "../services/public-website-entries.service";
import { useLanguage } from "@/modules/i18n/language-provider";
const headings: Record<"en" | "fr", Record<PublicEntryKind, string>> = { en: { blog: "Blog", testimonial: "Testimonials", faq: "Frequently Asked Questions" }, fr: { blog: "Blogue", testimonial: "Témoignages", faq: "Foire aux questions" } };
export function PublicWebsiteEntriesPage({ kind, slug }: { kind: PublicEntryKind; slug?: string }) {
  const { locale } = useLanguage();
  const [data, setData] = useState<PublicWebsiteEntry[] | PublicWebsiteEntry | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    getPublicEntries(kind, slug, controller.signal).then(setData).catch(() => { if (!controller.signal.aborted) setError("This content is unavailable."); });
    return () => controller.abort();
  }, [kind, slug]);
  return <main className="mx-auto min-h-[55vh] max-w-5xl px-5 py-12"><h1 className="text-3xl font-bold text-slate-950">{headings[locale][kind]}</h1>{error ? <p role="alert" className="mt-6">{locale === "fr" ? "Ce contenu est indisponible." : error}</p> : !data ? <p role="status" className="mt-6">{locale === "fr" ? "Chargement..." : "Loading..."}</p> : Array.isArray(data) ? data.length ? <div className="mt-8 grid gap-4">{data.map(item => <article key={item.slug} className="rounded-lg border p-5"><h2 className="text-xl font-bold">{kind === "blog" ? <Link className="text-emerald-800 hover:underline" href={`/blog/${item.slug}`}>{locale === "fr" ? item.titleFr || item.title : item.title}</Link> : locale === "fr" ? item.titleFr || item.title : item.title}</h2>{(item.summary || (locale === "fr" && item.summaryFr)) && <p className="mt-2 text-slate-600">{locale === "fr" ? item.summaryFr || item.summary : item.summary}</p>}{kind !== "blog" && <p className="mt-3 whitespace-pre-wrap text-slate-700">{locale === "fr" ? item.contentFr || item.content : item.content}</p>}{locale === "fr" && (!item.titleFr || !item.contentFr || (item.summary && !item.summaryFr)) && <p className="mt-2 text-xs text-slate-600">Traduction fran&#231;aise indisponible pour certains contenus.</p>}</article>)}</div> : <p className="mt-6 text-slate-600">{locale === "fr" ? "Aucun contenu publié pour le moment." : "No published content yet."}</p> : <article className="mt-8"><h2 className="text-2xl font-bold">{locale === "fr" ? data.titleFr || data.title : data.title}</h2>{(data.summary || (locale === "fr" && data.summaryFr)) && <p className="mt-3 text-slate-600">{locale === "fr" ? data.summaryFr || data.summary : data.summary}</p>}<p className="mt-6 whitespace-pre-wrap break-words leading-7">{locale === "fr" ? data.contentFr || data.content : data.content}</p>{locale === "fr" && (!data.titleFr || !data.contentFr || (data.summary && !data.summaryFr)) && <p className="mt-3 text-sm text-slate-600">Traduction fran&#231;aise indisponible pour certains contenus.</p>}</article>}</main>;
}
