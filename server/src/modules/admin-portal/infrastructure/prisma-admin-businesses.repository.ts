import { prisma } from "../../../infrastructure/database/prisma-client.js";
import { randomUUID } from "node:crypto";
import type { AdminBusinessCategoryInput, AdminBusinessFilter, AdminBusinessRepository, AdminBusinessReviewInput, AdminBusinessUpdateInput, AdminBusinessWriteInput, BusinessTrackingInput, BusinessTrackingType } from "../domain/admin-businesses.repository.js";
import { canReviewBusinessTransition } from "../domain/business-review-lifecycle.js";

const summary = { id: true, memberId: true, name: true, slug: true, status: true, publicationStatus: true, city: true, country: true, cityFr: true, countryFr: true, coOwnerName: true, businessStage: true, createdAt: true,
  _count: { select: { directoryVisits: { where: { visitType: "profile" } } } },
  member: { select: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
  categories: { orderBy: { category: { name: "asc" as const } }, select: { category: { select: { id: true, name: true } } } },
} as const;
function parseCityCountry(value: string | null | undefined) {
  if (!value?.trim()) return { city: null, country: null };
  const parts = value.split(",").map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => !part || part.length > 150)) throw new Error("BUSINESS_LOCATION_INVALID");
  return { city: parts[0], country: parts[1] };
}
function mapBusiness(row: any) {
  return { id: row.id, memberId: row.memberId, name: row.name, slug: row.slug, status: row.status, publicationStatus: row.publicationStatus,
    address: [row.city, row.country].filter(Boolean).join(", ") || null, directoryVisitCount: row._count?.directoryVisits ?? 0, coOwnerName: row.coOwnerName, businessStage: row.businessStage, createdAt: row.createdAt.toISOString(), owner: { id: row.member.user.id, name: [row.member.user.firstName, row.member.user.lastName].filter(Boolean).join(" "), email: row.member.user.email },
    categories: row.categories.map(({ category }: any) => category) };
}

export class PrismaAdminBusinessesRepository implements AdminBusinessRepository {
  async list(filter: AdminBusinessFilter) {
    const search = filter.search?.trim();
    const clauses: object[] = [];
    if (filter.status) clauses.push({ publicationStatus: filter.status });
    if (filter.categoryId) clauses.push({ categories: { some: { categoryId: filter.categoryId } } });
    if (search) clauses.push({ OR: [
      { name: { contains: search, mode: "insensitive" as const } },
      { city: { contains: search, mode: "insensitive" as const } }, { country: { contains: search, mode: "insensitive" as const } },
      { member: { user: { OR: [{ firstName: { contains: search, mode: "insensitive" as const } }, { lastName: { contains: search, mode: "insensitive" as const } }, { email: { contains: search, mode: "insensitive" as const } }] } } },
      { categories: { some: { category: { name: { contains: search, mode: "insensitive" as const } } } } },
    ] });
    const where = clauses.length ? { AND: clauses } : {};
    const [total, records, totalBusinesses, pendingReview, approved, rejected, suspended, directoryVisits] = await Promise.all([
      prisma.business.count({ where }),
      prisma.business.findMany({ where, select: summary, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (filter.page - 1) * filter.pageSize, take: filter.pageSize }),
      prisma.business.count(), prisma.business.count({ where: { publicationStatus: "pending_review" } }),
      prisma.business.count({ where: { publicationStatus: "approved" } }), prisma.business.count({ where: { publicationStatus: "rejected" } }),
      prisma.business.count({ where: { publicationStatus: "suspended" } }),
      prisma.businessDirectoryVisit.count({ where: { visitType: "directory" } }),
    ]);
    return { summary: { totalBusinesses, pendingReview, approved, rejected, suspended, directoryVisits }, rows: records.map(mapBusiness), total, page: filter.page, pageSize: filter.pageSize };
  }

  async categories() {
    return prisma.businessCategory.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, nameFr: true } });
  }

  async createCategory(actorId: string, input: AdminBusinessCategoryInput) {
    return prisma.$transaction(async (tx) => {
      const category = await tx.businessCategory.create({ data: { name: input.name, nameFr: input.nameFr } });
      await tx.auditLog.create({ data: { actorUserId: actorId, action: "ADMIN_BUSINESS_CATEGORY_CREATED", entityType: "BusinessCategory", entityId: category.id, details: { name: category.name } } });
      return { id: category.id, name: category.name, nameFr: category.nameFr };
    });
  }

  async updateCategory(id: string, actorId: string, input: AdminBusinessCategoryInput) {
    const current = await prisma.businessCategory.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!current) return null;
    return prisma.$transaction(async (tx) => {
      const category = await tx.businessCategory.update({ where: { id }, data: { name: input.name, nameFr: input.nameFr }, select: { id: true, name: true, nameFr: true } });
      await tx.auditLog.create({ data: { actorUserId: actorId, action: "ADMIN_BUSINESS_CATEGORY_UPDATED", entityType: "BusinessCategory", entityId: category.id, details: { previousName: current.name, name: category.name, nameFr: category.nameFr } } });
      return category;
    });
  }

  async owners() {
    const owners = await prisma.member.findMany({ where: { user: { status: "ACTIVE", deletedAt: null } }, orderBy: [{ user: { firstName: "asc" } }, { user: { lastName: "asc" } }], select: { id: true, user: { select: { firstName: true, lastName: true, email: true } } } });
    return owners.map((owner) => ({ id: owner.id, name: [owner.user.firstName, owner.user.lastName].filter(Boolean).join(" "), email: owner.user.email }));
  }

  async create(actorId: string, input: AdminBusinessWriteInput) {
    const [owner, categoryCount] = await Promise.all([
      prisma.member.findFirst({ where: { id: input.memberId, user: { status: "ACTIVE", deletedAt: null } }, select: { id: true } }),
      prisma.businessCategory.count({ where: { id: { in: input.categoryIds } } }),
    ]);
    if (!owner || categoryCount !== new Set(input.categoryIds).size) throw new Error("BUSINESS_OWNER_OR_CATEGORY_INVALID");
    const location = parseCityCountry(input.address);
    const base = input.name.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 250) || "business";
    const created = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({ data: { memberId: owner.id, name: input.name, slug: `${base}-${randomUUID().slice(0, 8)}`, description: input.description, address: null, addressFr: null, city: location.city, country: location.country, cityFr: null, countryFr: null, websiteUrl: input.websiteUrl, email: input.email, phone: input.phone, status: "active", publicationStatus: "pending_review", categories: { create: input.categoryIds.map((categoryId) => ({ category: { connect: { id: categoryId } } })) } }, select: { id: true } });
      await tx.auditLog.create({ data: { actorUserId: actorId, action: "ADMIN_BUSINESS_CREATED", entityType: "Business", entityId: business.id, details: { ownerMemberId: owner.id, publicationStatus: "pending_review" } } });
      return business;
    });
    return this.get(created.id);
  }

  async update(id: string, actorId: string, input: AdminBusinessUpdateInput) {
    const [current, categoryCount] = await Promise.all([
      prisma.business.findUnique({ where: { id }, select: { publicationStatus: true, status: true } }),
      prisma.businessCategory.count({ where: { id: { in: input.categoryIds } } }),
    ]);
    if (!current) return null;
    if (categoryCount !== new Set(input.categoryIds).size) throw new Error("BUSINESS_CATEGORY_INVALID");
    const location = parseCityCountry(input.address);
    await prisma.$transaction(async (tx) => {
      const updated = await tx.business.updateMany({ where: { id, publicationStatus: current.publicationStatus }, data: { name: input.name, description: input.description, address: null, addressFr: null, city: location.city, country: location.country, cityFr: null, countryFr: null, websiteUrl: input.websiteUrl, email: input.email, phone: input.phone, publicationStatus: "pending_review" } });
      if (updated.count !== 1) throw new Error("BUSINESS_STATE_CHANGED");
      await tx.businessCategoryAssignment.deleteMany({ where: { businessId: id } });
      if (input.categoryIds.length) await tx.businessCategoryAssignment.createMany({ data: input.categoryIds.map((categoryId) => ({ businessId: id, categoryId })) });
      await tx.auditLog.create({ data: { actorUserId: actorId, action: "ADMIN_BUSINESS_UPDATED", entityType: "Business", entityId: id, details: { previousPublicationStatus: current.publicationStatus, publicationStatus: "pending_review", operationalStatus: current.status } } });
    });
    return this.get(id);
  }

  async get(id: string) {
    const record = await prisma.business.findUnique({ where: { id }, select: {
      ...summary, description: true, descriptionFr: true, nameFr: true, coOwnerName: true, businessStage: true, addressFr: true, socialLinks: true, websiteUrl: true, email: true, phone: true, ownerNamePublic: true, descriptionPublic: true, addressPublic: true, websiteUrlPublic: true, socialLinksPublic: true, emailPublic: true, phonePublic: true,
      _count: { select: { directoryVisits: { where: { visitType: "profile" } } } },
      media: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, mediaType: true, caption: true, sortOrder: true } },
      trackingEntries: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true, entryType: true, details: true, createdAt: true, actor: { select: { firstName: true, lastName: true } } } },
      reviews: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true, reviewStatus: true, reviewComment: true, reviewedAt: true, createdAt: true, reviewer: { select: { firstName: true, lastName: true, email: true } } } },
    } });
    if (!record) return null;
    return { ...mapBusiness(record), nameFr: record.nameFr, coOwnerName: record.coOwnerName, businessStage: record.businessStage, description: record.description, descriptionFr: record.descriptionFr, addressFr: [record.cityFr, record.countryFr].filter(Boolean).join(", ") || null, socialLinks: record.socialLinks ?? [], websiteUrl: record.websiteUrl, email: record.email, phone: record.phone, city: record.city, country: record.country, cityFr: record.cityFr, countryFr: record.countryFr, ownerNamePublic: record.ownerNamePublic, descriptionPublic: record.descriptionPublic, addressPublic: record.addressPublic, websiteUrlPublic: record.websiteUrlPublic, socialLinksPublic: record.socialLinksPublic, emailPublic: record.emailPublic, phonePublic: record.phonePublic,
      media: record.media.map((item) => ({ id: item.id, mediaType: item.mediaType, caption: item.caption, sortOrder: item.sortOrder })),
      directoryVisitCount: record._count.directoryVisits,
      trackingEntries: record.trackingEntries.map((entry) => ({ id: entry.id, entryType: entry.entryType as BusinessTrackingType, details: entry.details, createdAt: entry.createdAt.toISOString(), actorName: [entry.actor.firstName, entry.actor.lastName].filter(Boolean).join(" ") })),
      reviews: record.reviews.map((review) => ({ id: review.id, status: review.reviewStatus, reason: review.reviewComment, reviewedAt: review.reviewedAt?.toISOString() ?? review.createdAt.toISOString(), reviewerName: review.reviewer ? [review.reviewer.firstName, review.reviewer.lastName].filter(Boolean).join(" ") : "Former reviewer" })) };
  }

  async track(id: string, actorId: string, input: BusinessTrackingInput) {
    const business = await prisma.business.findUnique({ where: { id }, select: { id: true } });
    if (!business) return null;
    return prisma.$transaction(async (tx) => {
      const entry = await tx.businessTrackingEntry.create({ data: { businessId: id, actorUserId: actorId, entryType: input.entryType, details: input.details }, select: { id: true, entryType: true, details: true, createdAt: true, actor: { select: { firstName: true, lastName: true } } } });
      await tx.auditLog.create({ data: { actorUserId: actorId, action: `ADMIN_BUSINESS_TRACKING_${input.entryType.toUpperCase()}`, entityType: "BusinessTrackingEntry", entityId: entry.id, details: { businessId: id, entryType: input.entryType } } });
      return { id: entry.id, entryType: input.entryType, details: entry.details, createdAt: entry.createdAt.toISOString(), actorName: [entry.actor.firstName, entry.actor.lastName].filter(Boolean).join(" ") };
    });
  }

  async review(id: string, actorId: string, input: AdminBusinessReviewInput) {
    const current = await prisma.business.findUnique({ where: { id }, select: { publicationStatus: true, status: true, name: true, member: { select: { userId: true } } } });
    if (!current) return null;
    if (!canReviewBusinessTransition(current.publicationStatus, input.status)) throw new Error("BUSINESS_REVIEW_TRANSITION_INVALID");
    try {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.business.updateMany({ where: { id, publicationStatus: current.publicationStatus }, data: { publicationStatus: input.status } });
        if (updated.count !== 1) throw new Error("BUSINESS_REVIEW_STATE_CHANGED");
        await tx.businessReview.create({ data: { businessId: id, reviewerUserId: actorId, reviewStatus: input.status, reviewComment: input.reason, reviewedAt: new Date() } });
        await tx.notification.create({ data: { userId: current.member.userId, title: "Business listing reviewed", body: `${current.name} was ${input.status}.${input.reason ? ` ${input.reason}` : ""}`, notificationType: "business" } });
        await tx.auditLog.create({ data: { actorUserId: actorId, action: `ADMIN_BUSINESS_${input.status.toUpperCase()}`, entityType: "Business", entityId: id, details: { previousPublicationStatus: current.publicationStatus, publicationStatus: input.status, operationalStatus: current.status, reason: input.reason } } });
      });
    } catch (error) { if (error instanceof Error && error.message === "BUSINESS_REVIEW_STATE_CHANGED") throw error; throw error; }
    return this.get(id);
  }
}
