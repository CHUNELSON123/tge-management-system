"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { BriefcaseBusiness, Building2, ClipboardCheck, Clock3, ExternalLink, Lightbulb, Plus, TrendingUp, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/modules/i18n/language-provider";
import { useMemberBusinesses } from "../hooks/use-member-businesses";
import { getMemberBusinessCategories, getMemberBusinessEligibility, saveMemberBusiness, translateMemberBusiness } from "../services/member-businesses.service";
import type { BusinessSocialLink, MemberBusiness, MemberBusinessCategory, MemberBusinessInput } from "../types/member-businesses.types";

export function MemberBusinessesPage() {
  const { locale, t } = useLanguage();
  const { data, loading, failed, retry } = useMemberBusinesses();
  const [formBusiness, setFormBusiness] = useState<MemberBusiness | null | undefined>(undefined);
  const searchParams = useSearchParams();
  const [eligibility, setEligibility] = useState<"checking" | "eligible" | "ineligible" | "unavailable">("checking");
  const openedFromDirectory = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken") ?? "";
    getMemberBusinessEligibility(token, controller.signal).then((result) => {
      if (!controller.signal.aborted) setEligibility(result.eligible ? "eligible" : "ineligible");
    }).catch(() => { if (!controller.signal.aborted) setEligibility("unavailable"); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (searchParams.get("new") === "1" && eligibility === "eligible" && !openedFromDirectory.current) {
      openedFromDirectory.current = true; setFormBusiness(null);
    }
  }, [searchParams, eligibility]);
  const [notice, setNotice] = useState("");
  const isFrench = locale === "fr";
  const text = isFrench ? {
    title: "Mes entreprises", intro: "Gérez les profils de vos entreprises et consultez leur statut.", add: "Ajouter une entreprise", active: "Entreprises actives", total: "Toutes les entreprises", publishedCount: "Profils publiés", draftCount: "Profils brouillons", profiles: "Mes profils d’entreprise", empty: "Aucune entreprise n’est associée à votre compte.", error: "Les entreprises sont temporairement indisponibles.", retry: "Réessayer", activeStatus: "Actif", inactiveStatus: "Inactif", published: "Publié", approved: "Approuvé, non publié", draft: "Brouillon", edit: "Modifier le profil", view: "Voir le profil", unavailable: "Votre modification sera envoyée pour examen.", tipTitle: "Conseils pour votre entreprise", tip: "Complétez votre profil d’entreprise pour améliorer sa visibilité et attirer des partenaires et des clients.", opportunities: "Opportunités", opportunitiesUnavailable: "Les opportunités ne sont pas encore disponibles sur cette page.", viewAll: "Voir toutes les opportunités", addAnother: "Vous souhaitez ajouter une autre entreprise ?", addAnotherCopy: "Gérez vos profils d’entreprise depuis votre compte membre.", status: "Statut",
  } : {
    title: "My Businesses", intro: "Manage your business profiles, track their status, and update your business information.", add: "Add New Business", active: "Active Businesses", total: "Total Businesses", publishedCount: "Published Profiles", draftCount: "Draft Profiles", profiles: "My Business Profiles", empty: "No businesses are associated with your account.", error: "Businesses are temporarily unavailable.", retry: "Retry", activeStatus: "Active", inactiveStatus: "Inactive", published: "Published", approved: "Approved, not published", draft: "Draft", edit: "Edit Profile", view: "View Profile", unavailable: "Your update will be submitted for review.", tipTitle: "Business Tips", tip: "Complete your business profile to get more visibility and attract potential partners and customers.", opportunities: "Opportunities", opportunitiesUnavailable: "Opportunity listings are not available on this page yet.", viewAll: "View all opportunities", addAnother: "Looking to add another business?", addAnotherCopy: "You can manage your business profiles from your member account.",
  };
  const businesses = data ?? [];
  const activeCount = businesses.filter((business) => business.status.toLowerCase() === "active").length;
  const publishedCount = businesses.filter((business) => business.status.toLowerCase() === "active" && business.publicationStatus.toLowerCase() === "approved").length;
  const draftCount = businesses.filter((business) => business.publicationStatus.toLowerCase() === "draft").length;
  const statusText = (business: { status: string; publicationStatus: string }) => {
    const activityStatus = business.status.toLowerCase();
    const publicationStatus = business.publicationStatus.toLowerCase();
    const readable = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
    const activity = activityStatus === "active" ? text.activeStatus : activityStatus === "inactive" ? text.inactiveStatus : readable(business.status);
    const publication = publicationStatus === "approved" ? activityStatus === "active" ? text.published : text.approved : publicationStatus === "draft" ? text.draft : readable(business.publicationStatus);
    return { activity, publication };
  };

  return <section aria-labelledby="member-businesses-title" className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 id="member-businesses-title" className="text-2xl font-bold text-[#111B16] sm:text-3xl">{text.title}</h1><p className="mt-2 text-sm text-[#59645D]">{text.intro}</p></div><button type="button" disabled={eligibility !== "eligible"} onClick={() => setFormBusiness(null)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#006B3B] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><Plus size={18}/>{text.add}</button></header>
    {eligibility === "ineligible" && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{isFrench ? "Vous devez avoir une adhésion active pour ajouter une entreprise. Contactez l’équipe TGE si vous avez besoin d’aide." : "You need active membership and the current $250 annual membership fee paid to list a business. Contact the TGE team if you need help."}</p>}
    {eligibility === "unavailable" && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{isFrench ? "Impossible de vérifier votre adhésion. Actualisez la page et réessayez." : "We could not check your membership. Refresh the page and try again."}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    {formBusiness !== undefined && <MemberBusinessForm locale={locale} business={formBusiness} onCancel={() => setFormBusiness(undefined)} onSaved={() => { setNotice(formBusiness ? (isFrench ? "Entreprise mise à jour et envoyée pour examen." : "Business updated and submitted for review.") : (isFrench ? "Entreprise envoyée pour examen." : "Business submitted for review.")); setFormBusiness(undefined); retry(); }}/ >}
    {loading ? <p role="status" className="rounded-xl border p-6 text-sm text-[#53645A]">{t("loading")}</p> : failed || !data ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{text.error}<button onClick={retry} className="ml-3 font-semibold underline">{text.retry}</button></div> : <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard icon={BriefcaseBusiness} label={text.active} value={activeCount} color="green"/>
        <MetricCard icon={Building2} label={text.total} value={businesses.length} color="blue"/>
        <MetricCard icon={ClipboardCheck} label={text.publishedCount} value={publishedCount} color="purple"/>
        <MetricCard icon={Clock3} label={text.draftCount} value={draftCount} color="amber"/>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
        <section className="rounded-xl border border-[#E6ECE8] p-4 sm:p-5" aria-labelledby="member-business-profiles"><h2 id="member-business-profiles" className="mb-4 font-bold text-[#17211B]">{text.profiles}</h2>
          {businesses.length ? <ul className="divide-y divide-[#E9EEEB]">{businesses.map((business) => { const status = statusText(business); const isPublic = business.status.toLowerCase() === "active" && business.publicationStatus.toLowerCase() === "approved"; return <li key={business.id} className="py-4 first:pt-0 last:pb-0"><article className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 sm:grid-cols-[96px_minmax(0,1fr)_140px] sm:items-center sm:gap-4"><span className="grid h-[72px] w-[72px] place-items-center rounded-xl bg-[#EFF7F1] text-[#087443] sm:h-24 sm:w-24"><BriefcaseBusiness size={32} aria-hidden="true"/></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-[#17211B]">{business.name}</h3><span className={`rounded-md px-2 py-1 text-xs font-semibold ${business.status.toLowerCase() === "active" ? "bg-[#E7F5EC] text-[#087443]" : "bg-[#F1F2F2] text-[#59645D]"}`}>{status.activity}</span></div><p className="mt-1 text-sm text-[#59645D]">{status.publication}</p>{business.reviewReason && <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900">{isFrench ? "Motif de l’examen : " : "Review reason: "}{business.reviewReason}</p>}{business.description && <p className="mt-2 line-clamp-2 text-sm text-[#59645D]">{business.description}</p>}{business.categories.length > 0 && <ul className="mt-2 flex flex-wrap gap-2">{business.categories.map((category) => <li key={category} className="rounded-md bg-[#F1F3F2] px-2 py-1 text-xs text-[#39443D]">{category}</li>)}</ul>}</div><div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:grid-cols-1"><button type="button" onClick={() => setFormBusiness(business)} className="min-h-9 rounded-lg border border-[#0A7A43] px-3 text-sm font-semibold text-[#087443]">{text.edit}</button>{isPublic ? <Link href={`/business-directory/${business.slug}`} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-[#006B3B] px-3 text-sm font-semibold text-white">{text.view}<ExternalLink size={14}/></Link> : <button type="button" disabled title={status.publication} className="min-h-9 cursor-not-allowed rounded-lg bg-[#006B3B] px-3 text-sm font-semibold text-white opacity-50">{text.view}</button>}</div></article></li>; })}</ul> : <p className="rounded-lg border border-dashed border-[#CBD8CE] p-5 text-sm text-[#59645D]">{text.empty}</p>}
        </section>
        <aside className="hidden space-y-4 xl:block"><section className="rounded-xl border border-[#E6ECE8] p-4"><h2 className="flex items-center gap-2 font-bold"><Lightbulb size={19} className="text-[#087443]" aria-hidden="true"/>{text.tipTitle}</h2><p className="mt-3 text-sm leading-5 text-[#59645D]">{text.tip}</p></section><section className="rounded-xl border border-[#E6ECE8] p-4"><h2 className="flex items-center gap-2 font-bold"><BriefcaseBusiness size={18} className="text-[#087443]" aria-hidden="true"/>{text.opportunities}</h2><p className="mt-3 text-sm leading-5 text-[#59645D]">{text.opportunitiesUnavailable}</p><button type="button" disabled className="mt-3 text-sm font-semibold text-[#087443] opacity-50">{text.viewAll} →</button></section></aside>
      </div>
      <aside className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F1F8F3] p-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#087443]"><TrendingUp size={20}/></span><div><h2 className="font-bold">{text.addAnother}</h2><p className="mt-1 text-sm text-[#59645D]">{text.addAnotherCopy}</p></div></div><button type="button" disabled={eligibility !== "eligible"} onClick={() => setFormBusiness(null)} className="min-h-10 rounded-lg border border-[#0A7A43] px-4 text-sm font-semibold text-[#087443] disabled:cursor-not-allowed disabled:opacity-50">{text.add}</button></aside>
    </>}
  </section>;
}

function MemberBusinessForm({ locale, business, onCancel, onSaved }: { locale: string; business: MemberBusiness | null; onCancel: () => void; onSaved: () => void }) {
  const french = locale === "fr";
  const [categories, setCategories] = useState<MemberBusinessCategory[]>([]);
  const [selected, setSelected] = useState<string[]>(business?.categoryAssignments.map((item) => item.id) ?? []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [name, setName] = useState(business?.name ?? "");
  const [nameFr, setNameFr] = useState(business?.nameFr ?? "");
  const [coOwnerName, setCoOwnerName] = useState(business?.coOwnerName ?? "");
  const [businessStage, setBusinessStage] = useState<"operating" | "developing_idea">(business?.businessStage ?? "operating");
  const [description, setDescription] = useState(business?.description ?? "");
  const [descriptionFr, setDescriptionFr] = useState(business?.descriptionFr ?? "");
  const [address, setAddress] = useState(business?.address ?? "");
  const [addressFr, setAddressFr] = useState(business?.addressFr ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(business?.websiteUrl ?? "");
  const [email, setEmail] = useState(business?.email ?? "");
  const [phone, setPhone] = useState(business?.phone ?? "");
  const [socialLinks, setSocialLinks] = useState<BusinessSocialLink[]>(business?.socialLinks ?? []);
  const [visibility, setVisibility] = useState({
    ownerNamePublic: business?.ownerNamePublic ?? true, descriptionPublic: business?.descriptionPublic ?? true,
    addressPublic: business?.addressPublic ?? true, websiteUrlPublic: business?.websiteUrlPublic ?? true,
    socialLinksPublic: business?.socialLinksPublic ?? true, emailPublic: business?.emailPublic ?? true, phonePublic: business?.phonePublic ?? true,
  });
  useEffect(() => {
    const controller = new AbortController();
    const accessToken = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken") ?? "";
    void getMemberBusinessCategories(accessToken, controller.signal).then(setCategories).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Categories are unavailable.");
    });
    return () => controller.abort();
  }, []);
  function setPublic(key: keyof typeof visibility, value: boolean) { setVisibility((current) => ({ ...current, [key]: value })); }
  function addSocialLink() { setSocialLinks((current) => [...current, { platform: "", url: "" }]); }
  function updateSocialLink(index: number, key: keyof BusinessSocialLink, value: string) {
    setSocialLinks((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
  }
  async function translate() {
    if (!name.trim()) { setError(french ? "Saisissez d’abord le nom de l’entreprise." : "Enter the business name before translating."); return; }
    setTranslating(true); setError("");
    try {
      const accessToken = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken") ?? "";
      const result = await translateMemberBusiness(accessToken, { name: name.trim(), ...(description.trim() ? { description: description.trim() } : {}), ...(address.trim() ? { address: address.trim() } : {}) });
      setNameFr(result.nameFr);
      if (result.descriptionFr !== undefined) setDescriptionFr(result.descriptionFr);
      if (result.addressFr !== undefined) setAddressFr(result.addressFr);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Translation is unavailable."); }
    finally { setTranslating(false); }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const input: MemberBusinessInput = {
      name: name.trim(), nameFr: nameFr.trim(), coOwnerName: coOwnerName.trim() || null, businessStage,
      description: description.trim() || null, descriptionFr: descriptionFr.trim() || null, categoryIds: selected,
      address: address.trim() || null, addressFr: addressFr.trim() || null, websiteUrl: websiteUrl.trim() || null,
      socialLinks: socialLinks.filter((item) => item.platform.trim() && item.url.trim()).map((item) => ({ platform: item.platform.trim(), url: item.url.trim() })),
      email: email.trim() || null, phone: phone.trim() || null, ...visibility,
    };
    try {
      const accessToken = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken") ?? "";
      await saveMemberBusiness(accessToken, input, business?.id);
      onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Business could not be saved."); }
    finally { setBusy(false); }
  }
  const visibilityLabels = french
    ? [["ownerNamePublic", "Afficher le nom du propriétaire"], ["descriptionPublic", "Afficher la description"], ["addressPublic", "Afficher l’emplacement"], ["websiteUrlPublic", "Afficher le site web"], ["socialLinksPublic", "Afficher les réseaux sociaux"], ["emailPublic", "Afficher le courriel"], ["phonePublic", "Afficher le téléphone"]] as const
    : [["ownerNamePublic", "Show owner name"], ["descriptionPublic", "Show description"], ["addressPublic", "Show location"], ["websiteUrlPublic", "Show website"], ["socialLinksPublic", "Show social handles"], ["emailPublic", "Show email"], ["phonePublic", "Show phone"]] as const;
  const labelClass = "block text-sm font-semibold";
  const inputClass = "mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3";
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-5">
    <form onSubmit={submit} className="max-h-[92dvh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
      <div><h2 className="text-xl font-bold">{business ? french ? "Modifier l’entreprise" : "Edit Business" : french ? "Ajouter une entreprise" : "Add Business"}</h2><p className="mt-1 text-sm text-slate-600">{french ? "Les modifications seront envoyées à l’administrateur pour examen." : "Every submission and edit is sent to an administrator for review."}</p></div>
      {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>{french ? "Nom de l’entreprise (anglais)" : "Business name (English)"}<input required maxLength={250} value={name} onChange={(event) => setName(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Nom de l’entreprise (français)" : "Business name (French)"}<input required maxLength={250} value={nameFr} onChange={(event) => setNameFr(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Nom du copropriétaire (facultatif)" : "Co-owner name (optional)"}<input maxLength={200} value={coOwnerName} onChange={(event) => setCoOwnerName(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "État de l’entreprise" : "Business stage"}<select value={businessStage} onChange={(event) => setBusinessStage(event.target.value as typeof businessStage)} className={inputClass}><option value="operating">{french ? "Entreprise en activité" : "Operating business"}</option><option value="developing_idea">{french ? "Idée déjà en développement" : "Business idea already in development"}</option></select></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{french ? "Description (anglais et français)" : "Description (English and French)"}</h3><button type="button" disabled={translating} onClick={() => void translate()} className="min-h-9 rounded-md border border-emerald-700 px-3 text-xs font-semibold text-emerald-800 disabled:opacity-50">{translating ? (french ? "Traduction…" : "Translating…") : (french ? "Traduire de l’anglais vers le français" : "Translate English to French")}</button></div>
      <div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>{french ? "Description (anglais)" : "Description (English)"}<textarea maxLength={20000} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 min-h-24 w-full rounded-md border border-slate-300 p-3"/></label><label className={labelClass}>{french ? "Description (français)" : "Description (French)"}<textarea maxLength={20000} value={descriptionFr} onChange={(event) => setDescriptionFr(event.target.value)} className="mt-1 min-h-24 w-full rounded-md border border-slate-300 p-3"/></label></div>
      <fieldset><legend className="text-sm font-semibold">{french ? "Catégories" : "Categories"}</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{categories.map((category) => <label key={category.id} className="flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm"><input type="checkbox" checked={selected.includes(category.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id))}/>{category.name}</label>)}</div>{!categories.length && <p className="mt-1 text-xs text-slate-500">{french ? "Aucune catégorie disponible pour le moment; vous pouvez envoyer le profil sans catégorie." : "No categories have been configured yet; you can submit without one."}</p>}</fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>{french ? "Emplacement (anglais)" : "Location (English)"}<input maxLength={1000} value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Emplacement (français)" : "Location (French)"}<input maxLength={1000} value={addressFr} onChange={(event) => setAddressFr(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Site web (HTTPS)" : "Website (HTTPS)"}<input type="url" pattern="https://.*" maxLength={1000} value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Courriel de l’entreprise" : "Business email"}<input type="email" maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass}/></label>
        <label className={labelClass}>{french ? "Téléphone de l’entreprise" : "Business phone"}<input maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass}/></label>
      </div>
      <fieldset className="rounded-md border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">{french ? "Réseaux sociaux" : "Social handles"}</legend>{socialLinks.map((link, index) => <div key={index} className="mt-2 grid gap-2 sm:grid-cols-[1fr_2fr_auto]"><label className="text-xs">{french ? "Plateforme" : "Platform"}<input required maxLength={80} value={link.platform} onChange={(event) => updateSocialLink(index, "platform", event.target.value)} className={inputClass}/></label><label className="text-xs">URL<input required type="url" value={link.url} onChange={(event) => updateSocialLink(index, "url", event.target.value)} className={inputClass}/></label><button type="button" onClick={() => setSocialLinks((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="mt-5 min-h-10 rounded-md border px-3 text-sm">{french ? "Retirer" : "Remove"}</button></div>)}<button type="button" disabled={socialLinks.length >= 12} onClick={addSocialLink} className="mt-2 min-h-9 rounded-md border px-3 text-xs font-semibold disabled:opacity-50">{french ? "Ajouter un réseau social" : "Add social handle"}</button></fieldset>
      <fieldset className="rounded-md border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">{french ? "Informations publiques" : "Public information"}</legend><p className="mb-2 text-xs text-slate-600">{french ? "Décidez quelles informations apparaissent sur le profil public." : "Choose which information appears on the public profile."}</p><div className="grid gap-2 sm:grid-cols-2">{visibilityLabels.map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={visibility[key]} onChange={(event) => setPublic(key, event.target.checked)}/>{label}</label>)}</div></fieldset>
      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={onCancel} className="min-h-11 rounded-md border px-4 text-sm font-semibold">{french ? "Annuler" : "Cancel"}</button><button disabled={busy} className="min-h-11 rounded-md bg-[#006B3B] px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? (french ? "Enregistrement…" : "Saving…") : business ? (french ? "Enregistrer et envoyer" : "Save and Submit") : (french ? "Envoyer pour examen" : "Submit for Review")}</button></div>
    </form>
  </div>;
}

function MetricCard({ icon: Icon, label, value, color }: { icon: LucideIcon; label: string; value: number; color: "green" | "blue" | "purple" | "amber" }) {
  const colors = {
    green: "bg-[#F1F8F3] text-[#087443]",
    blue: "bg-[#EFF6FC] text-[#1877C9]",
    purple: "bg-[#F6F0FA] text-[#8550AE]",
    amber: "bg-[#FFF7E8] text-[#C57A00]",
  };
  return <article className={`flex min-h-[88px] items-center gap-3 rounded-xl border border-white p-3 sm:p-4 ${colors[color]}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/70"><Icon size={21} aria-hidden="true"/></span><div className="min-w-0"><p className="text-[11px] font-semibold leading-4 text-[#59645D] sm:text-xs">{label}</p><p className="mt-1 text-2xl font-bold leading-none text-[#111B16]">{value}</p></div></article>;
}
