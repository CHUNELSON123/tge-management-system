import type { BusinessSocialLink, MemberBusiness, MemberBusinessCategory, MemberBusinessEligibility, MemberBusinessInput, MemberBusinessTranslation } from "../types/member-businesses.types";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function read<T>(response: Response, fallback: string): Promise<T> {
  const body = await response.json().catch(() => null) as { message?: string; data?: T } | null;
  if (!response.ok || body?.data === undefined) throw Object.assign(new Error(body?.message || fallback), { status: response.status });
  return body.data;
}

export async function getMemberBusinesses(token: string, signal?: AbortSignal): Promise<MemberBusiness[]> {
  return read(await fetch(`${API_URL}/api/member/businesses`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal }), "Businesses are unavailable.");
}
export async function getMemberBusinessEligibility(token: string, signal?: AbortSignal): Promise<MemberBusinessEligibility> {
  return read(await fetch(`${API_URL}/api/member/businesses/eligibility`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal }), "Business listing eligibility is unavailable.");
}
export async function getMemberBusinessCategories(token: string, signal?: AbortSignal): Promise<MemberBusinessCategory[]> {
  return read(await fetch(`${API_URL}/api/member/businesses/categories`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal }), "Business categories are unavailable.");
}
export async function translateMemberBusiness(token: string, input: { name: string; description?: string; address?: string }): Promise<MemberBusinessTranslation> {
  return read(await fetch(`${API_URL}/api/member/businesses/translate`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify(input) }), "Business translation is unavailable.");
}
export async function saveMemberBusiness(token: string, input: MemberBusinessInput, id?: string): Promise<MemberBusiness> {
  return read(await fetch(`${API_URL}/api/member/businesses${id ? `/${encodeURIComponent(id)}` : ""}`, { method: id ? "PATCH" : "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify(input) }), "Business could not be saved.");
}
export type { BusinessSocialLink };
