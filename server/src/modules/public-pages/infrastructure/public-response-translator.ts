import type { NextFunction, Request, RequestHandler, Response } from "express";
import { GoogleTranslationService } from "../../../common/services/google-translation.service.js";

type TextField = { record: Record<string, unknown>; key: string; text: string; index?: number };
const textFields = new Set(["title", "summary", "content", "description", "shortDescription", "venue", "eligibility", "targetAudience", "deliveryMode", "eventTitle", "altText"]);
const arrayTextFields = new Set(["learningObjectives", "programContent"]);
const settingsTextFields = new Set([
  "aboutTitle", "aboutContent", "aboutHeroTitle", "aboutHeroIntro", "aboutMission", "aboutVision", "aboutValuesSummary",
  "aboutInclusionTitle", "aboutInclusionText", "aboutCollaborationTitle", "aboutCollaborationText", "aboutInnovationTitle",
  "aboutInnovationText", "aboutIntegrityTitle", "aboutIntegrityText", "aboutImpactTitle", "aboutImpactText", "aboutImpactStatement",
  "aboutImpactNote", "aboutCommunityTitle", "aboutCommunityText", "contactTitle", "contactSubheading", "contactContent",
  "contactChannels", "contactFormTitle", "contactFormCopy", "contactPartnerTitle", "contactPartnerCopy", "contactPartnerLink",
]);
const maxBatchCharacters = 25000;
const maxBatchItems = 100;
interface TextTranslationProvider { translateTexts(texts: string[]): Promise<string[]> }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export class PublicResponseTranslator {
  private readonly cache = new Map<string, string>();

  constructor(private readonly google: TextTranslationProvider = new GoogleTranslationService()) {}

  async translate(data: unknown): Promise<unknown> {
    const fields: TextField[] = [];
    const visit = (value: unknown, parentKey = "") => {
      if (Array.isArray(value)) { for (const item of value) visit(item, parentKey); return; }
      if (!isRecord(value)) return;
      for (const [key, field] of Object.entries(value)) {
        if (typeof field === "string" && (textFields.has(key) || settingsTextFields.has(key)) && !value[`${key}Fr`] && field.trim() && field.length <= maxBatchCharacters) {
          fields.push({ record: value, key, text: field });
        } else if (key === "name" && typeof field === "string" && !value.nameFr &&
          ((typeof value.slug === "string" && typeof value.description === "string" && !Array.isArray(value.categories) && !("websiteUrl" in value)) || "count" in value || parentKey === "categories")) {
          fields.push({ record: value, key, text: field });
        } else if (arrayTextFields.has(key) && Array.isArray(field) && !value[`${key}Fr`]) {
          field.forEach((item, index) => { if (typeof item === "string" && item.trim() && item.length <= maxBatchCharacters) fields.push({ record: value, key, text: item, index }); });
        }
        visit(field, key);
      }
    };
    visit(data);

    const uniqueTexts = [...new Set(fields.map((field) => field.text).filter((text) => !this.cache.has(text)))];
    const batches: string[][] = [];
    let batch: string[] = [];
    let characters = 0;
    for (const text of uniqueTexts) {
      if (batch.length > 0 && (batch.length >= maxBatchItems || characters + text.length > maxBatchCharacters)) {
        batches.push(batch); batch = []; characters = 0;
      }
      batch.push(text); characters += text.length;
    }
    if (batch.length > 0) batches.push(batch);

    for (const texts of batches) {
      try {
        const translated = await this.google.translateTexts(texts);
        texts.forEach((text, index) => {
          this.cache.set(text, translated[index]);
          if (this.cache.size > 5000) this.cache.delete(this.cache.keys().next().value as string);
        });
      } catch {
        continue;
      }
    }

    for (const field of fields) {
      const translated = this.cache.get(field.text);
      if (!translated) continue;
      if (field.index !== undefined) {
        const current = field.record[field.key];
        if (Array.isArray(current)) current[field.index] = translated;
      } else field.record[field.key] = translated;
    }
    return data;
  }
}

export function createPublicResponseTranslationMiddleware(translator = new PublicResponseTranslator()): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== "GET" || req.query.locale !== "fr") { next(); return; }
    const sendJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode < 200 || res.statusCode >= 300 || !isRecord(body) || !("data" in body)) return sendJson(body);
      void translator.translate(body.data).then((data) => sendJson({ ...body, data })).catch(() => sendJson(body));
      return res;
    }) as Response["json"];
    next();
  };
}
