export type BusinessStage = "operating" | "developing_idea";
export interface BusinessSocialLink { platform: string; url: string }
export interface BusinessVisibility {
  ownerNamePublic: boolean; descriptionPublic: boolean; addressPublic: boolean; websiteUrlPublic: boolean;
  socialLinksPublic: boolean; emailPublic: boolean; phonePublic: boolean;
}
export interface MemberBusiness extends BusinessVisibility {
  id: string; name: string; nameFr: string | null; slug: string; description: string | null; descriptionFr: string | null;
  ownerName: string; coOwnerName: string | null; businessStage: BusinessStage; socialLinks: BusinessSocialLink[];
  status: string; publicationStatus: string; reviewReason: string | null; categories: string[];
  categoryAssignments: Array<{ id: string; name: string }>; address: string | null; addressFr: string | null;
  websiteUrl: string | null; email: string | null; phone: string | null;
}
export interface MemberBusinessInput extends BusinessVisibility {
  name: string; nameFr: string; coOwnerName: string | null; businessStage: BusinessStage;
  description: string | null; descriptionFr: string | null; categoryIds: string[];
  address: string | null; addressFr: string | null; websiteUrl: string | null;
  socialLinks: BusinessSocialLink[]; email: string | null; phone: string | null;
}
export interface MemberBusinessCategory { id: string; name: string }
export interface MemberBusinessEligibility { eligible: boolean; membershipStatus: string | null; annualFeePaid: boolean; feeCurrency: string | null }
export interface MemberBusinessTranslation { nameFr: string; descriptionFr?: string; addressFr?: string }
