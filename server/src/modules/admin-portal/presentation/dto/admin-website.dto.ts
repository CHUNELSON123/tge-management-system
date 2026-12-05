import { z } from "zod";
const slug = z.string().trim().min(1).max(280).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens.");
const title = z.string().trim().min(1).max(250);
const content = z.string().trim().min(1).max(100000).refine((value) => !/<\/?[a-z][^>]*>/i.test(value), "Content must be plain text until rich-text sanitization is approved.");
export const websiteIdSchema = z.string().uuid();
export const websiteContentQuerySchema = z.object({
  search: z.string().trim().max(150).optional(), type: z.enum(["page", "news", "blog", "testimonial", "faq", "media"]).optional(), status: z.enum(["draft", "published", "archived"]).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1), pageSize: z.coerce.number().int().min(1).max(25).default(10),
});
export const websiteTranslationSchema = z.object({ title: z.string().trim().min(1).max(250), summary: z.string().trim().max(500).optional(), content: z.string().trim().min(1).max(25000).refine((value) => !/<\/?[a-z][^>]*>/i.test(value), "Content must be plain text.") }).strict();
const titleFr = z.string().trim().max(250).nullable().optional();
const summaryFr = z.string().trim().max(500).nullable().optional();
const contentFr = z.string().trim().max(100000).refine((value) => !/<\/?[a-z][^>]*>/i.test(value), "Content must be plain text.").nullable().optional();
export const websitePageWriteSchema = z.object({ slug, title, content, titleFr, contentFr }).strict();
export const websiteNewsWriteSchema = z.object({ slug, title, summary: z.string().trim().min(1).max(500), content, titleFr, summaryFr, contentFr }).strict();
export const websiteEntryWriteSchema = z.object({ slug, title, summary: z.string().trim().max(500).optional(), content, titleFr, summaryFr, contentFr }).strict();
export const websiteTransitionSchema = z.object({ status: z.enum(["draft", "published", "archived"]) }).strict();
