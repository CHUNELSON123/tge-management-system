import { randomUUID } from "node:crypto";
import { prisma } from "../../../infrastructure/database/prisma-client.js";
import type { BusinessSocialLink, MemberBusiness, MemberBusinessEligibility, MemberBusinessesRepository, MemberBusinessInput, MemberBusinessCategory } from "../domain/member-businesses.repository.js";
import { canSubmitBusinessListing } from "../domain/business-listing-eligibility.js";

const businessSelect = {
  id: true, name: true, nameFr: true, slug: true, description: true, descriptionFr: true, coOwnerName: true, businessStage: true,
  city: true, country: true, cityFr: true, countryFr: true, status: true, publicationStatus: true,
  websiteUrl: true, email: true, phone: true, socialLinks: true, ownerNamePublic: true, descriptionPublic: true, addressPublic: true,
  websiteUrlPublic: true, socialLinksPublic: true, emailPublic: true, phonePublic: true,
  coOwnerMember: { select: { user: { select: { email: true } } } },
} as const;

export class PrismaMemberBusinessesRepository implements MemberBusinessesRepository {
  constructor(private readonly database = prisma) {}
  async findForUser(userId: string): Promise<MemberBusiness[] | null> {
    const member = await this.database.member.findUnique({ where: { userId }, select: {
      user: { select: { firstName: true, lastName: true } },
      businesses: { orderBy: [{ createdAt: "desc" }, { id: "asc" }], select: {
        ...businessSelect,
        reviews: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1, select: { reviewStatus: true, reviewComment: true } },
        categories: { orderBy: { category: { name: "asc" } }, select: { category: { select: { id: true, name: true, nameFr: true } } } },
      } },
    } });
    if (!member) return null;
    const ownerName = [member.user.firstName, member.user.lastName].filter(Boolean).join(" ");
    return member.businesses.map((business) => ({
      id: business.id, name: business.name, nameFr: business.nameFr, slug: business.slug, description: business.description, descriptionFr: business.descriptionFr,
      ownerName, coOwnerName: business.coOwnerName, coOwnerEmail: business.coOwnerMember?.user.email ?? null, businessStage: business.businessStage as MemberBusiness["businessStage"],
      status: business.status, publicationStatus: business.publicationStatus,
      reviewReason: business.reviews[0]?.reviewStatus === business.publicationStatus ? business.reviews[0].reviewComment : null,
      categories: business.categories.map(({ category }) => category.name), categoryAssignments: business.categories.map(({ category }) => category),
      city: business.city, country: business.country, cityFr: business.cityFr, countryFr: business.countryFr,
      websiteUrl: business.websiteUrl, email: business.email, phone: business.phone,
      socialLinks: Array.isArray(business.socialLinks) ? business.socialLinks as unknown as BusinessSocialLink[] : [],
      ownerNamePublic: business.ownerNamePublic, descriptionPublic: business.descriptionPublic, addressPublic: business.addressPublic,
      websiteUrlPublic: business.websiteUrlPublic, socialLinksPublic: business.socialLinksPublic, emailPublic: business.emailPublic, phonePublic: business.phonePublic,
    }));
  }

  async eligibility(userId: string, year = new Date().getUTCFullYear()): Promise<MemberBusinessEligibility> {
    const member = await this.database.member.findUnique({ where: { userId }, select: {
      membershipStatus: true, charges: { where: { fee: { category: "membership" }, periodKey: String(year) }, select: {
        amountMinor: true, currency: true, periodKey: true, fee: { select: { category: true } },
        payments: { select: { kind: true, status: true, amountMinor: true, voidedAt: true } },
      } },
    } });
    if (!member) return { eligible: false, membershipStatus: null, annualFeePaid: false, feeCurrency: null };
    const state = canSubmitBusinessListing(member.membershipStatus, member.charges.map((charge) => ({
      amountMinor: charge.amountMinor, currency: charge.currency, periodKey: charge.periodKey, feeCategory: charge.fee.category, payments: charge.payments,
    })), year);
    return { ...state, membershipStatus: member.membershipStatus };
  }

  categories(): Promise<MemberBusinessCategory[]> {
    return this.database.businessCategory.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, nameFr: true } });
  }

  async saveForUser(userId: string, input: MemberBusinessInput, id?: string): Promise<MemberBusiness | null> {
    const member = await this.database.member.findUnique({ where: { userId }, select: { id: true, membershipStatus: true } });
    if (!member) return null;
    if (!id) {
      const eligibility = await this.eligibility(userId);
      if (member.membershipStatus?.toLowerCase() !== "active") throw new Error("ACTIVE_MEMBERSHIP_REQUIRED");
      if (!eligibility.annualFeePaid) throw new Error("ANNUAL_MEMBERSHIP_FEE_REQUIRED");
    }

    let coOwner: { id: string; name: string } | null = null;
    if (input.coOwnerEmail) {
      const coOwnerUser = await this.database.user.findUnique({ where: { email: input.coOwnerEmail.toLowerCase() }, select: { id: true, firstName: true, lastName: true, memberProfile: { select: { id: true } } } });
      if (!coOwnerUser?.memberProfile || coOwnerUser.id === userId) throw new Error("CO_OWNER_ACTIVE_MEMBERSHIP_REQUIRED");
      const coOwnerEligibility = await this.eligibility(coOwnerUser.id);
      if (!coOwnerEligibility.eligible) throw new Error("CO_OWNER_ACTIVE_MEMBERSHIP_REQUIRED");
      coOwner = { id: coOwnerUser.memberProfile.id, name: [coOwnerUser.firstName, coOwnerUser.lastName].filter(Boolean).join(" ") };
    }

    const categoryCount = await this.database.businessCategory.count({ where: { id: { in: input.categoryIds } } });
    if (categoryCount !== new Set(input.categoryIds).size) throw new Error("BUSINESS_CATEGORY_INVALID");
    const details = {
      name: input.name, nameFr: input.nameFr, description: input.description, descriptionFr: input.descriptionFr,
      coOwnerMemberId: coOwner?.id ?? null, coOwnerName: coOwner?.name ?? null, businessStage: input.businessStage,
      city: input.city, country: input.country, cityFr: input.cityFr, countryFr: input.countryFr, address: null, addressFr: null,
      websiteUrl: input.websiteUrl, socialLinks: input.socialLinks as never, email: input.email, phone: input.phone,
      ownerNamePublic: input.ownerNamePublic, descriptionPublic: input.descriptionPublic, addressPublic: input.addressPublic,
      websiteUrlPublic: input.websiteUrlPublic, socialLinksPublic: input.socialLinksPublic, emailPublic: input.emailPublic, phonePublic: input.phonePublic,
    };
    let businessId: string;
    if (id) {
      const owned = await this.database.business.findFirst({ where: { id, memberId: member.id }, select: { id: true, publicationStatus: true } });
      if (!owned) return null;
      businessId = owned.id;
      await this.database.$transaction(async (tx) => {
        const updated = await tx.business.updateMany({ where: { id, memberId: member.id, publicationStatus: owned.publicationStatus }, data: { ...details, publicationStatus: "pending_review" } });
        if (updated.count !== 1) throw new Error("BUSINESS_STATE_CHANGED");
        await tx.businessCategoryAssignment.deleteMany({ where: { businessId } });
        if (input.categoryIds.length) await tx.businessCategoryAssignment.createMany({ data: input.categoryIds.map((categoryId) => ({ businessId, categoryId })) });
        await tx.auditLog.create({ data: { actorUserId: userId, action: "MEMBER_BUSINESS_UPDATED", entityType: "Business", entityId: businessId, details: { publicationStatus: "pending_review", businessStage: input.businessStage } } });
      });
    } else {
      const base = input.name.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 250) || "business";
      const slug = `${base}-${randomUUID().slice(0, 8)}`;
      const created = await this.database.$transaction(async (tx) => {
        const business = await tx.business.create({ data: { memberId: member.id, ...details, slug, status: "active", publicationStatus: "pending_review", categories: { create: input.categoryIds.map((categoryId) => ({ category: { connect: { id: categoryId } } })) } }, select: { id: true } });
        await tx.auditLog.create({ data: { actorUserId: userId, action: "MEMBER_BUSINESS_CREATED", entityType: "Business", entityId: business.id, details: { publicationStatus: "pending_review", businessStage: input.businessStage, hasCoOwner: !!coOwner } } });
        return business;
      });
      businessId = created.id;
    }
    const saved = await this.database.business.findUnique({ where: { id: businessId }, select: { ...businessSelect, categories: { orderBy: { category: { name: "asc" } }, select: { category: { select: { id: true, name: true, nameFr: true } } } } } });
    if (!saved) return null;
    const owner = await this.database.user.findUniqueOrThrow({ where: { id: userId }, select: { firstName: true, lastName: true } });
    return {
      id: saved.id, name: saved.name, nameFr: saved.nameFr, slug: saved.slug, description: saved.description, descriptionFr: saved.descriptionFr,
      ownerName: [owner.firstName, owner.lastName].filter(Boolean).join(" "), coOwnerName: saved.coOwnerName, coOwnerEmail: saved.coOwnerMember?.user.email ?? null, businessStage: saved.businessStage as MemberBusiness["businessStage"],
      status: saved.status, publicationStatus: saved.publicationStatus, reviewReason: null,
      city: saved.city, country: saved.country, cityFr: saved.cityFr, countryFr: saved.countryFr,
      websiteUrl: saved.websiteUrl, email: saved.email, phone: saved.phone, socialLinks: Array.isArray(saved.socialLinks) ? saved.socialLinks as unknown as BusinessSocialLink[] : [],
      ownerNamePublic: saved.ownerNamePublic, descriptionPublic: saved.descriptionPublic, addressPublic: saved.addressPublic,
      websiteUrlPublic: saved.websiteUrlPublic, socialLinksPublic: saved.socialLinksPublic, emailPublic: saved.emailPublic, phonePublic: saved.phonePublic,
      categories: saved.categories.map(({ category }) => category.name), categoryAssignments: saved.categories.map(({ category }) => category),
    };
  }
}
