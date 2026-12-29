"use client";

import type { FormEvent } from "react";
import type { MemberProfile, MemberProfileUpdate, MemberSocialLink } from "../services/member-profile.service";
import { useLanguage } from "@/modules/i18n/language-provider";

type EditableValue = string | number | string[] | MemberSocialLink[] | null;

export function MemberProfessionalDetails({ profile, draft, editing, onChange, onSubmit }: {
  profile: MemberProfile;
  draft: MemberProfileUpdate;
  editing: boolean;
  onChange: (key: keyof MemberProfileUpdate, value: EditableValue) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { t } = useLanguage();
  const professional = profile.professional;
  const stageKey = ({ ideation: "profileStageIdeation", pre_startup: "profileStagePreStartup", startup: "profileStageStartup", growing: "profileStageGrowing" } as const)[professional.entrepreneurialStage as "ideation" | "pre_startup" | "startup" | "growing"];
  const inputClass = "mt-1 min-h-11 w-full rounded-md border border-[#D7E0DA] px-3 text-sm font-normal text-[#17211B] focus:border-[#087340] focus:outline-none focus:ring-2 focus:ring-[#087340]/20";
  const labelClass = "text-xs font-semibold text-[#075C32]";
  const socialPlatforms = ["LinkedIn", "Instagram", "Facebook", "Other"];
  function socialUrl(platform: string) {
    return (draft.socialLinks ?? []).find((link) => link.platform === platform)?.url ?? "";
  }
  function setSocialUrl(platform: string, url: string) {
    const links = (draft.socialLinks ?? []).filter((link) => link.platform !== platform);
    if (url.trim()) links.push({ platform, url: url.trim() });
    onChange("socialLinks", links);
  }

  return <form id="member-profile-form" noValidate onSubmit={onSubmit} className="rounded-xl border border-[#E6ECE8] bg-white p-4 sm:p-6">
    <div><h2 className="font-bold text-[#17211B]">{t("profileProfessionalDetails")}</h2><p className="mt-1 text-sm text-[#59645D]">{t("profileProfessionalIntro")}</p></div>
    {editing ? <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className={labelClass}>{t("profileProfessionalTitle")}<input maxLength={150} value={draft.professionalTitle ?? ""} onChange={(event) => onChange("professionalTitle", event.target.value || null)} className={inputClass} /></label>
      <label className={labelClass}>{t("profileOrganisation")}<input maxLength={200} value={draft.organization ?? ""} onChange={(event) => onChange("organization", event.target.value || null)} className={inputClass} /></label>
      <label className={labelClass}>{t("profileIndustry")}<input maxLength={150} value={draft.industry ?? ""} onChange={(event) => onChange("industry", event.target.value || null)} className={inputClass} /></label>
      <label className={labelClass}>{t("profileYearsExperience")}<input type="number" min={0} max={70} value={draft.yearsExperience ?? ""} onChange={(event) => onChange("yearsExperience", event.target.value === "" ? null : Number(event.target.value))} className={inputClass} /></label>
      <label className={labelClass + " sm:col-span-2"}>{t("profileSkills")}<input maxLength={1000} value={(draft.skills ?? []).join(", ")} onChange={(event) => onChange("skills", event.target.value.split(",").map((skill) => skill.trim()).filter(Boolean).slice(0, 30))} placeholder={t("profileSkillsPlaceholder")} className={inputClass} /><span className="mt-1 block font-normal text-[#68736C]">{t("profileSkillsHelp")}</span></label>
      <label className={labelClass + " sm:col-span-2"}>{t("profileEntrepreneurialStage")}<select value={draft.entrepreneurialStage ?? ""} onChange={(event) => onChange("entrepreneurialStage", event.target.value || null)} className={inputClass + " bg-white"}><option value="">{t("profileNotProvided")}</option><option value="ideation">{t("profileStageIdeation")}</option><option value="pre_startup">{t("profileStagePreStartup")}</option><option value="startup">{t("profileStageStartup")}</option><option value="growing">{t("profileStageGrowing")}</option></select></label>
      <label className={labelClass + " sm:col-span-2"}>{t("profileProjectSummary")}<textarea rows={3} maxLength={3000} value={draft.projectSummary ?? ""} onChange={(event) => onChange("projectSummary", event.target.value || null)} className={inputClass + " py-2"} /></label>
      <label className={labelClass + " sm:col-span-2"}>{t("profileSupportNeeds")}<textarea rows={3} maxLength={2000} value={draft.supportNeeds ?? ""} onChange={(event) => onChange("supportNeeds", event.target.value || null)} className={inputClass + " py-2"} /></label>
      <label className={labelClass + " sm:col-span-2"}>{t("profileWebsite")}<input type="url" maxLength={1000} value={draft.websiteUrl ?? ""} onChange={(event) => onChange("websiteUrl", event.target.value || null)} placeholder="https://example.com" className={inputClass} /></label>
      {socialPlatforms.map((platform) => <label key={platform} className={labelClass}>{platform}<input type="url" maxLength={1000} value={socialUrl(platform)} onChange={(event) => setSocialUrl(platform, event.target.value)} placeholder="https://..." className={inputClass} /></label>)}
      <p className="text-xs font-normal text-[#68736C] sm:col-span-2">{t("profileProfessionalPrivateNote")}</p>
    </div> : <dl className="mt-5 grid gap-5 sm:grid-cols-2">
      <div><dt className="text-xs font-medium text-[#075C32]">{t("profileProfessionalTitle")}</dt><dd className="mt-1 text-sm text-[#17211B]">{professional.professionalTitle || t("profileNotProvided")}</dd></div>
      <div><dt className="text-xs font-medium text-[#075C32]">{t("profileOrganisation")}</dt><dd className="mt-1 text-sm text-[#17211B]">{professional.organization || t("profileNotProvided")}</dd></div>
      <div><dt className="text-xs font-medium text-[#075C32]">{t("profileIndustry")}</dt><dd className="mt-1 text-sm text-[#17211B]">{professional.industry || t("profileNotProvided")}</dd></div>
      <div><dt className="text-xs font-medium text-[#075C32]">{t("profileYearsExperience")}</dt><dd className="mt-1 text-sm text-[#17211B]">{professional.yearsExperience ?? t("profileNotProvided")}</dd></div>
      <div className="sm:col-span-2"><dt className="text-xs font-medium text-[#075C32]">{t("profileSkills")}</dt><dd className="mt-1 text-sm text-[#17211B]">{professional.skills.join(", ") || t("profileNotProvided")}</dd></div>
      <div><dt className="text-xs font-medium text-[#075C32]">{t("profileEntrepreneurialStage")}</dt><dd className="mt-1 text-sm text-[#17211B]">{stageKey ? t(stageKey) : t("profileNotProvided")}</dd></div>
      <div className="sm:col-span-2"><dt className="text-xs font-medium text-[#075C32]">{t("profileProjectSummary")}</dt><dd className="mt-1 whitespace-pre-wrap text-sm text-[#17211B]">{professional.projectSummary || t("profileNotProvided")}</dd></div>
      <div className="sm:col-span-2"><dt className="text-xs font-medium text-[#075C32]">{t("profileSupportNeeds")}</dt><dd className="mt-1 whitespace-pre-wrap text-sm text-[#17211B]">{professional.supportNeeds || t("profileNotProvided")}</dd></div>
      <div className="sm:col-span-2"><dt className="text-xs font-medium text-[#075C32]">{t("profileWebsite")}</dt><dd className="mt-1 break-all text-sm">{professional.websiteUrl ? <a href={professional.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[#087340] underline">{professional.websiteUrl}</a> : t("profileNotProvided")}</dd></div>
      <div className="sm:col-span-2"><dt className="text-xs font-medium text-[#075C32]">{t("profileSocialMedia")}</dt><dd className="mt-1 flex flex-wrap gap-3 text-sm">{professional.socialLinks.length ? professional.socialLinks.map((link) => <a key={link.platform} href={link.url} target="_blank" rel="noopener noreferrer" className="text-[#087340] underline">{link.platform}</a>) : t("profileNotProvided")}</dd></div>
    </dl>}
  </form>;
}
