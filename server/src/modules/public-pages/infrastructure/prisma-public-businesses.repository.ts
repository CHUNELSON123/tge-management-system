import { prisma } from "../../../infrastructure/database/prisma-client.js";
import { ACTIVE_BUSINESS_STATUS, APPROVED_BUSINESS_PUBLICATION_STATUS } from "../application/public-content-policy.js";
import { canSubmitBusinessListing } from "../../member-portal/domain/business-listing-eligibility.js";
import type { PublicBusinessDetails, PublicBusinessPage, PublicBusinessQuery, PublicBusinessRepository, PublicBusinessSummary } from "../application/get-public-businesses.usecase.js";

const baseBusinessWhere = { status: ACTIVE_BUSINESS_STATUS, publicationStatus: APPROVED_BUSINESS_PUBLICATION_STATUS };
const summaryFields = {
  id: true, slug: true, name: true, nameFr: true, description: true, descriptionFr: true,
  city: true, country: true, cityFr: true, countryFr: true, coOwnerName: true, businessStage: true, socialLinks: true,
  ownerNamePublic: true, descriptionPublic: true, addressPublic: true, websiteUrlPublic: true, socialLinksPublic: true,
  member: { select: { user: { select: { firstName: true, lastName: true } } } },
  coOwnerMember: { select: { user: { select: { firstName: true, lastName: true } } } },
  categories: { select: { category: { select: { id: true, name: true, nameFr: true } } }, orderBy: { category: { name: "asc" } } },
} as const;
export const safePublicBusinessWebsite = (value: string | null) => { if (!value) return null; try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; } };
function safeSocialLinks(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || !("platform" in item) || !("url" in item) || typeof item.platform !== "string" || typeof item.url !== "string") return [];
    const url = safePublicBusinessWebsite(item.url); return url ? [{ platform: item.platform, url }] : [];
  });
}
function localizedLocation(record: { city: string | null; country: string | null; cityFr: string | null; countryFr: string | null }, locale: "en" | "fr") {
  const values = locale === "fr" ? [record.cityFr ?? record.city, record.countryFr ?? record.country] : [record.city, record.country];
  return values.filter((value): value is string => !!value?.trim()).join(", ") || null;
}
function toSummary(record: any, locale: "en" | "fr"): PublicBusinessSummary {
  const user = record.member.user;
  const coOwnerUser = record.coOwnerMember?.user;
  return {
    id: record.id, slug: record.slug, name: locale === "fr" ? record.nameFr ?? record.name : record.name,
    description: record.descriptionPublic ? (locale === "fr" ? record.descriptionFr ?? record.description : record.description) : null,
    address: record.addressPublic ? localizedLocation(record, locale) : null,
    ownerName: record.ownerNamePublic ? [user.firstName, user.lastName].filter(Boolean).join(" ") || null : null,
    coOwnerName: record.ownerNamePublic && coOwnerUser ? [coOwnerUser.firstName, coOwnerUser.lastName].filter(Boolean).join(" ") || null : null,
    businessStage: record.businessStage,
    socialLinks: record.socialLinksPublic ? safeSocialLinks(record.socialLinks) : [],
    categories: record.categories.map(({ category }: any) => ({ id: category.id, name: locale === "fr" ? category.nameFr ?? category.name : category.name })),
  };
}

export class PrismaPublicBusinessesRepository implements PublicBusinessRepository {
  constructor(private readonly database = prisma) {}

  private async eligibleMemberIds(year = new Date().getUTCFullYear()): Promise<string[]> {
    const members = await this.database.member.findMany({ select: {
      id: true, membershipStatus: true, user: { select: { status: true, deletedAt: true } }, charges: { where: { fee: { category: "membership" }, periodKey: String(year) }, select: {
        amountMinor: true, currency: true, periodKey: true, fee: { select: { category: true } },
        payments: { select: { kind: true, status: true, amountMinor: true, voidedAt: true } },
      } },
    } });
    return members.filter((member) => member.user.status === "ACTIVE" && member.user.deletedAt === null && canSubmitBusinessListing(member.membershipStatus, member.charges.map((charge) => ({
      amountMinor: charge.amountMinor, currency: charge.currency, periodKey: charge.periodKey, feeCategory: charge.fee.category, payments: charge.payments,
    })), year).eligible).map((member) => member.id);
  }

  async listApprovedBusinesses(query: PublicBusinessQuery): Promise<PublicBusinessPage> {
    const eligibleMemberIds = await this.eligibleMemberIds();
    const where = {
      ...baseBusinessWhere,
      memberId: { in: eligibleMemberIds },
      member: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } },
      OR: [{ coOwnerMemberId: null, coOwnerName: null }, { coOwnerMemberId: { in: eligibleMemberIds }, coOwnerMember: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } } }],
      ...(query.q ? { AND: [{ OR: [
        { name: { contains: query.q, mode: "insensitive" as const } }, { nameFr: { contains: query.q, mode: "insensitive" as const } },
        { description: { contains: query.q, mode: "insensitive" as const } }, { descriptionFr: { contains: query.q, mode: "insensitive" as const } },
        { city: { contains: query.q, mode: "insensitive" as const } }, { cityFr: { contains: query.q, mode: "insensitive" as const } },
        { country: { contains: query.q, mode: "insensitive" as const } }, { countryFr: { contains: query.q, mode: "insensitive" as const } },
        { categories: { some: { category: { OR: [{ name: { contains: query.q, mode: "insensitive" as const } }, { nameFr: { contains: query.q, mode: "insensitive" as const } }] } } } },
      ] }] } : {}),
      ...(query.categoryId ? { categories: { some: { categoryId: query.categoryId } } } : {}),
    };
    await this.database.businessDirectoryVisit.create({ data: { visitType: "directory" } });
    const [total, records] = await this.database.$transaction([
      this.database.business.count({ where }),
      this.database.business.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: summaryFields }),
    ], { isolationLevel: "RepeatableRead" });
    return { items: records.map((record: any) => toSummary(record, query.locale)), total, page: query.page, pageSize: query.pageSize, totalPages: Math.ceil(total / query.pageSize) };
  }

  async listPublicCategories(locale: "en" | "fr") {
    const eligibleMemberIds = await this.eligibleMemberIds();
    const visibleBusinessWhere = {
      ...baseBusinessWhere, memberId: { in: eligibleMemberIds },
      member: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } },
      OR: [{ coOwnerMemberId: null, coOwnerName: null }, { coOwnerMemberId: { in: eligibleMemberIds }, coOwnerMember: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } } }],
    };
    const records = await this.database.businessCategory.findMany({ where: { businesses: { some: { business: visibleBusinessWhere } } }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, nameFr: true, _count: { select: { businesses: { where: { business: visibleBusinessWhere } } } } } });
    return records.map((record: any) => ({ id: record.id, name: locale === "fr" ? record.nameFr ?? record.name : record.name, count: record._count.businesses }));
  }

  async findApprovedBusinessBySlug(slug: string, locale: "en" | "fr"): Promise<PublicBusinessDetails | null> {
    const eligibleMemberIds = await this.eligibleMemberIds();
    const record = await this.database.business.findFirst({ where: {
      slug, ...baseBusinessWhere, memberId: { in: eligibleMemberIds },
      member: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } },
      OR: [{ coOwnerMemberId: null, coOwnerName: null }, { coOwnerMemberId: { in: eligibleMemberIds }, coOwnerMember: { is: { user: { is: { status: "ACTIVE" as const, deletedAt: null } } } } }],
    }, select: { ...summaryFields, websiteUrl: true } });
    if (!record) return null;
    await this.database.businessDirectoryVisit.create({ data: { businessId: record.id, visitType: "profile" } });
    return { ...toSummary(record, locale), websiteUrl: record.websiteUrlPublic ? safePublicBusinessWebsite(record.websiteUrl) : null, email: null, phone: null };
  }
}
