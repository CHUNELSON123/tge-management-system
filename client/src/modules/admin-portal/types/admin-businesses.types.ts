export type BusinessPublicationStatus = "draft" | "pending_review" | "approved" | "rejected" | "suspended" | string;
export interface AdminBusinessSummary { totalBusinesses: number; pendingReview: number; approved: number; rejected: number; suspended: number; directoryVisits?: number }
export interface AdminBusinessRow {
  id: string; memberId: string; name: string; slug: string; status: string; publicationStatus: BusinessPublicationStatus; address: string | null; directoryVisitCount?: number; createdAt: string;
  owner: { id: string; name: string; email: string }; categories: Array<{ id: string; name: string; nameFr?: string | null }>;
}
export interface AdminBusinessTrackingEntry { id: string; entryType: "referral" | "growth" | "outcome"; details: string; createdAt: string; actorName: string }
export interface AdminBusinessPage { summary: AdminBusinessSummary; rows: AdminBusinessRow[]; total: number; page: number; pageSize: number }
export interface AdminBusinessDetail extends AdminBusinessRow {
  description: string | null; descriptionFr: string | null; nameFr: string | null; coOwnerName: string | null; businessStage: "operating" | "developing_idea";
  addressFr: string | null; city: string | null; country: string | null; cityFr: string | null; countryFr: string | null; directoryVisitCount: number; socialLinks: Array<{ platform: string; url: string }>;
  ownerNamePublic: boolean; descriptionPublic: boolean; addressPublic: boolean; websiteUrlPublic: boolean; socialLinksPublic: boolean; emailPublic: boolean; phonePublic: boolean;
  websiteUrl: string | null; email: string | null; phone: string | null;
  media: Array<{ id: string; mediaType: string; caption: string | null; sortOrder: number }>;
  trackingEntries: AdminBusinessTrackingEntry[];
  reviews: Array<{ id: string; status: string; reason: string | null; reviewedAt: string; reviewerName: string }>;
}
export interface AdminBusinessCategory { id: string; name: string; nameFr?: string | null }
export interface AdminBusinessOwner { id: string; name: string; email: string }
