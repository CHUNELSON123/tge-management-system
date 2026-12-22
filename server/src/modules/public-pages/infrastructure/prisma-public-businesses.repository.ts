import { prisma } from "../../../infrastructure/database/prisma-client.js";
import { ACTIVE_BUSINESS_STATUS, APPROVED_BUSINESS_PUBLICATION_STATUS } from "../application/public-content-policy.js";
import type { PublicBusinessDetails, PublicBusinessPage, PublicBusinessQuery, PublicBusinessRepository, PublicBusinessSummary } from "../application/get-public-businesses.usecase.js";
const publicBusinessWhere = { status: ACTIVE_BUSINESS_STATUS, publicationStatus: APPROVED_BUSINESS_PUBLICATION_STATUS };
const summaryFields = {
  id: true, slug: true, name: true, nameFr: true, description: true, descriptionFr: true, address: true, addressFr: true,
  coOwnerName: true, businessStage: true, socialLinks: true, ownerNamePublic: true, descriptionPublic: true, addressPublic: true, socialLinksPublic: true,
  member: { select: { user: { select: { firstName: true, lastName: true } } } },
  categories: { select: { category: { select: { id: true, name: true, nameFr: true } } }, orderBy: { category: { name: "asc" } } },
} as const;
export const safePublicBusinessWebsite = (value: string | null) => { if (!value) return null; try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; } catch { return null; } };
const socialLinks = (value: unknown) => Array.isArray(value) ? value.flatMap((v) => {
  if (!v || typeof v !== "object" || !("platform" in v) || !("url" in v) || typeof v.platform !== "string" || typeof v.url !== "string") return [];
  const url = safePublicBusinessWebsite(v.url); return url ? [{ platform: v.platform, url }] : [];
}) : [];
function toSummary(record: any, locale: "en" | "fr"): PublicBusinessSummary {
  const user = record.member.user;
  return {
    id: record.id, slug: record.slug, name: locale === "fr" ? record.nameFr ?? record.name : record.name,
    description: record.descriptionPublic ? (locale === "fr" ? record.descriptionFr ?? record.description : record.description) : null,
    address: record.addressPublic ? (locale === "fr" ? record.addressFr ?? record.address : record.address) : null,
    ownerName: record.ownerNamePublic ? [user.firstName, user.lastName].filter(Boolean).join(" ") || null : null,
    coOwnerName: record.ownerNamePublic ? record.coOwnerName : null, businessStage: record.businessStage,
    socialLinks: record.socialLinksPublic ? socialLinks(record.socialLinks) : [],
    categories: record.categories.map(({ category }: any) => ({ id: category.id, name: locale === "fr" ? category.nameFr ?? category.name : category.name })),
  };
}
export class PrismaPublicBusinessesRepository implements PublicBusinessRepository {
  constructor(private readonly database = prisma) {}
  async listApprovedBusinesses(query: PublicBusinessQuery): Promise<PublicBusinessPage> {
    const where = { ...publicBusinessWhere, ...(query.q ? { OR: [
      { name: { contains: query.q, mode: "insensitive" as const } }, { nameFr: { contains: query.q, mode: "insensitive" as const } },
      { description: { contains: query.q, mode: "insensitive" as const } }, { descriptionFr: { contains: query.q, mode: "insensitive" as const } },
      { categories: { some: { category: { OR: [{ name: { contains: query.q, mode: "insensitive" as const } }, { nameFr: { contains: query.q, mode: "insensitive" as const } }] } } } },
    ] } : {}), ...(query.categoryId ? { categories: { some: { categoryId: query.categoryId } } } : {}) };
    const [total, records] = await this.database.$transaction([
      this.database.business.count({ where }),
      this.database.business.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: summaryFields }),
    ], { isolationLevel: "RepeatableRead" });
    return { items: records.map((r: any) => toSummary(r, query.locale)), total, page: query.page, pageSize: query.pageSize, totalPages: Math.ceil(total / query.pageSize) };
  }
  async listPublicCategories(locale: "en" | "fr") {
    const records = await this.database.businessCategory.findMany({ where: { businesses: { some: { business: publicBusinessWhere } } }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, nameFr: true, _count: { select: { businesses: { where: { business: publicBusinessWhere } } } } } });
    return records.map((r: any) => ({ id: r.id, name: locale === "fr" ? r.nameFr ?? r.name : r.name, count: r._count.businesses }));
  }
  async findApprovedBusinessBySlug(slug: string, locale: "en" | "fr"): Promise<PublicBusinessDetails | null> {
    const record = await this.database.business.findFirst({ where: { slug, ...publicBusinessWhere }, select: { ...summaryFields, websiteUrl: true, email: true, phone: true, websiteUrlPublic: true, emailPublic: true, phonePublic: true } });
    if (!record) return null;
    return { ...toSummary(record, locale), websiteUrl: record.websiteUrlPublic ? safePublicBusinessWebsite(record.websiteUrl) : null,
      email: record.emailPublic && record.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email) ? record.email : null,
      phone: record.phonePublic && record.phone && /^\+?[\d\s().-]{5,30}$/.test(record.phone) ? record.phone : null };
  }
}
