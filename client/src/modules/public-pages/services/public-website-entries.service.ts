export type PublicEntryKind = "blog" | "testimonial" | "faq";
export interface PublicWebsiteEntry { slug: string; title: string; summary: string | null; content: string; publishedAt: string; titleFr?: string | null; summaryFr?: string | null; contentFr?: string | null }
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const localeQuery = () => typeof window !== "undefined" && window.localStorage.getItem("tge.language") === "fr" ? "?locale=fr" : "";
export async function getPublicEntries(kind: PublicEntryKind, slug?: string, signal?: AbortSignal): Promise<PublicWebsiteEntry[] | PublicWebsiteEntry> {
  const response = await fetch(`${API}/api/public/website-content/${kind}${slug ? `/${encodeURIComponent(slug)}` : ""}${localeQuery()}`, { signal, cache: "no-store" });
  const body = await response.json().catch(() => null) as { data?: PublicWebsiteEntry[] | PublicWebsiteEntry } | null;
  if (!response.ok || !body?.data) throw new Error("Content is unavailable.");
  return body.data;
}
