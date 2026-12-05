"use client";
import { useEffect, useState } from "react";
import { websiteSettingsService, type PublicWebsiteSettings } from "../services/website-settings.service";
import { useLanguage } from "@/modules/i18n/language-provider";
export function useWebsiteSettings() {
  const { locale } = useLanguage();
  const [settings, setSettings] = useState<PublicWebsiteSettings | null>(null);
  useEffect(() => { const controller = new AbortController(); websiteSettingsService.public(controller.signal).then(setSettings).catch(() => {}); return () => controller.abort(); }, [locale]);
  return settings;
}
