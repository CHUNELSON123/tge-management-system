"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Mail, Phone, MapPin, CalendarDays, ArrowLeft, UserRound } from "lucide-react";
import { useLanguage } from "@/modules/i18n/language-provider";
import { useAdminMembershipApplication } from "../hooks/use-admin-membership-application";

function dateLabel(value: string | null, locale: string) {
  if (!value) return null;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));
}

export function AdminMembershipApplicationDetailPage() {
  const params = useParams<{ applicationId: string }>();
  const { t, locale } = useLanguage();
  const { application, loading, failed, errorMessage, busy, message, decide, retry } = useAdminMembershipApplication(params.applicationId);
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const fr = locale === "fr";

  if (loading) return <main role="status" className="p-5 text-sm text-[#52645A]">{t("adminApplicationsLoading")}</main>;
  if (failed || !application) return <main className="space-y-4 rounded-xl border border-[#E4EBE6] bg-white p-6"><p role="alert" className="text-sm text-[#52645A]">{fr ? "Impossible de charger cette demande." : "This application could not be loaded."}{errorMessage ? <span className="mt-2 block text-xs text-[#7A4A12]">{errorMessage}</span> : null}</p>{failed && <button type="button" onClick={retry} className="min-h-10 rounded-md border border-[#147E4A] px-4 text-sm font-semibold text-[#075C32]">{t("retry")}</button>}<Link href="/admin/members/applications" className="block text-sm font-semibold text-[#075C32]">{fr ? "Retour aux demandes" : "Back to applications"}</Link></main>;

  const fields: Array<[string, string | null]> = [
    [fr ? "Prénom" : "First name", application.firstName],
    [fr ? "Nom" : "Last name", application.lastName],
    [fr ? "Adresse e-mail" : "Email address", application.email],
    [fr ? "Téléphone" : "Phone number", application.phone],
    [fr ? "Lieu de résidence" : "Location", application.location],
    [fr ? "Date de naissance" : "Date of birth", dateLabel(application.dateOfBirth, locale)],
    [fr ? "Genre" : "Gender", application.gender],
    [fr ? "Nationalité" : "Nationality", application.nationality],
    [fr ? "Langue préférée" : "Preferred language", application.preferredLanguage],
    [fr ? "Fuseau horaire" : "Timezone", application.timezone],
  ];
  const feedback: Record<string, string> = {
    approved: fr ? "Demande approuvée." : "Application approved.",
    "approved-email-failed": fr ? "Demande approuvée, mais l'invitation n'a pas pu être envoyée." : "Application approved, but the activation invitation could not be sent.",
    rejected: fr ? "Demande rejetée." : "Application rejected.",
    "rejected-email-failed": fr ? "Demande rejetée, mais la notification n'a pas pu être envoyée." : "Application rejected, but the notification could not be sent.",
    "already-reviewed": fr ? "Cette demande a déjà été traitée." : "This application has already been reviewed.",
    "decision-failed": fr ? "La décision n'a pas pu être enregistrée." : "The decision could not be saved.",
  };

  return <section className="mx-auto max-w-[1000px] space-y-5">
    <nav aria-label={t("breadcrumbNavigation")} className="flex flex-wrap items-center gap-2 text-sm text-[#5B665F]"><Link href="/" className="hover:text-[#075C32]">{t("home")}</Link><ChevronRight size={14} /><Link href="/admin" className="hover:text-[#075C32]">{t("adminPortal")}</Link><ChevronRight size={14} /><Link href="/admin/members" className="hover:text-[#075C32]">{t("adminMembers")}</Link><ChevronRight size={14} /><Link href="/admin/members/applications" className="hover:text-[#075C32]">{t("adminMembershipApplications")}</Link><ChevronRight size={14} /><span aria-current="page" className="font-semibold text-[#075C32]">{fr ? "Détails de la demande" : "Application details"}</span></nav>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-[#17211B]">{fr ? "Examiner la demande d'adhésion" : "Review membership application"}</h1><p className="mt-1 text-sm text-[#52645A]">{fr ? "Vérifiez les informations soumises avant de prendre une décision." : "Review the information submitted by the applicant before making a decision."}</p></div><Link href="/admin/members/applications" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#D7E3DA] bg-white px-4 text-sm font-semibold text-[#075C32]"><ArrowLeft size={16} />{fr ? "Retour" : "Back"}</Link></div>
    {message && <p role="status" className="rounded-lg border border-[#DCE5DF] bg-[#F7FAF8] p-3 text-sm text-[#25352B]">{feedback[message] ?? message}</p>}
    <article className="rounded-xl border border-[#E4EBE6] bg-white p-5 shadow-[0_1px_3px_#0b3d2510]">
      <div className="flex items-center gap-3 border-b border-[#EDF1EE] pb-4"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#EAF3ED] text-[#075C32]"><UserRound size={22} /></div><div className="min-w-0"><h2 className="text-lg font-bold text-[#17211B]">{application.firstName} {application.lastName}</h2><p className="text-xs text-[#65736A]">{fr ? "Demande soumise le" : "Submitted"} {dateLabel(application.createdAt, locale)}</p></div><span className="ml-auto rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{application.status}</span></div>
      <div className="grid gap-5 py-5 sm:grid-cols-2">{fields.map(([label, value], index) => <div key={label} className="min-w-0"><p className="text-xs font-medium text-[#65736A]">{label}</p><p className="mt-1 break-words text-sm font-semibold text-[#25352B]">{value?.trim() || (fr ? "Non renseigné" : "Not provided")}</p>{index === 2 && <Mail className="sr-only" />}{index === 3 && <Phone className="sr-only" />}{index === 4 && <MapPin className="sr-only" />}{index === 5 && <CalendarDays className="sr-only" />}</div>)}</div>
      <div className="border-t border-[#EDF1EE] pt-4"><h3 className="text-xs font-semibold text-[#65736A]">{fr ? "Présentation / Biographie" : "About the applicant"}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#25352B]">{application.bio?.trim() || (fr ? "Aucune présentation fournie." : "No biography provided.")}</p></div>
    </article>
    {application.status === "PENDING" ? <section className="rounded-xl border border-[#E4EBE6] bg-white p-4"><h2 className="text-sm font-bold text-[#17211B]">{fr ? "Décision de l'administrateur" : "Administrator decision"}</h2><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void decide("approve")} className="min-h-10 rounded-md bg-[#006B3B] px-4 text-sm font-bold text-white disabled:opacity-50">{busy ? t("adminSaving") : t("adminApprove")}</button><button type="button" disabled={busy} onClick={() => setRejecting((value) => !value)} className="min-h-10 rounded-md border border-orange-200 px-4 text-sm font-semibold text-orange-800 disabled:opacity-50">{t("adminReject")}</button></div>{rejecting && <form className="mt-4 space-y-2" onSubmit={(event) => { event.preventDefault(); if (reason.trim()) void decide("reject", reason.trim()).then((success) => { if (success) setRejecting(false); }); }}><label className="block text-sm font-semibold text-[#25352B]">{t("adminRejectionReason")}<textarea required maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 min-h-24 w-full rounded-md border border-[#DCE5DF] p-3 text-sm outline-none focus:border-[#147E4A]" /></label><button type="submit" disabled={busy || !reason.trim()} className="min-h-10 rounded-md border border-orange-200 px-4 text-sm font-semibold text-orange-800 disabled:opacity-50">{busy ? t("adminSaving") : t("adminReject")}</button></form>}</section> : <p className="rounded-lg border border-[#E4EBE6] bg-white p-4 text-sm text-[#52645A]">{fr ? "Cette demande a déjà été traitée." : "This application has already been reviewed."}{application.rejectionReason ? ` ${fr ? "Motif" : "Reason"}: ${application.rejectionReason}` : ""}</p>}
  </section>;
}
