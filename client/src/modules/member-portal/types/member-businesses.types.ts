export type BusinessStage = "operating" | "developing_idea";
export interface BusinessSocialLink { platform: string; url: string }
export interface BusinessVisibility {
  ownerNamePublic: boolean; descriptionPublic: boolean; addressPublic: boolean; websiteUrlPublic: boolean; socialLinksPublic: boolean;
}
export interface MemberBusiness extends BusinessVisibility {
  id: string; name: string; nameFr: string | null; slug: string; description: string | null; descriptionFr: string | null;
  ownerName: string; coOwnerName: string | null; coOwnerEmail: string | null; businessStage: BusinessStage; socialLinks: BusinessSocialLink[];
  status: string; publicationStatus: string; reviewReason: string | null; categories: string[];
  categoryAssignments: Array<{ id: string; name: string; nameFr: string | null }>;
  city: string | null; country: string | null; cityFr: string | null; countryFr: string | null;
  websiteUrl: string | null; email: string | null; phone: string | null;
}
export interface MemberBusinessInput extends BusinessVisibility {
  sourceLanguage: "en" | "fr"; name: string; coOwnerEmail: string | null; businessStage: BusinessStage;
  description: string | null; categoryIds: string[]; city: string; country: string;
  websiteUrl: string | null; socialLinks: BusinessSocialLink[]; email: string | null; phone: string | null;
}
export interface MemberBusinessCategory { id: string; name: string; nameFr: string | null }
export interface MemberBusinessEligibility { eligible: boolean; membershipStatus: string | null; annualFeePaid: boolean; feeCurrency: string | null }
