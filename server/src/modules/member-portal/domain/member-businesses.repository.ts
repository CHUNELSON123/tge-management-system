export type BusinessStage = "operating" | "developing_idea";
export interface BusinessSocialLink { platform: string; url: string }
export interface BusinessVisibility {
  ownerNamePublic: boolean; descriptionPublic: boolean; addressPublic: boolean; websiteUrlPublic: boolean;
  socialLinksPublic: boolean; emailPublic: boolean; phonePublic: boolean;
}
export interface MemberBusiness extends BusinessVisibility {
  id: string; name: string; nameFr: string | null; slug: string; description: string | null; descriptionFr: string | null;
  ownerName: string; coOwnerName: string | null; coOwnerEmail: string | null; businessStage: BusinessStage;
  city: string | null; country: string | null; cityFr: string | null; countryFr: string | null;
  socialLinks: BusinessSocialLink[]; status: string; publicationStatus: string; categories: string[];
  categoryAssignments: Array<{ id: string; name: string; nameFr: string | null }>; reviewReason: string | null;
  websiteUrl: string | null; email: string | null; phone: string | null;
}
export interface MemberBusinessInput extends BusinessVisibility {
  name: string; nameFr: string; coOwnerEmail: string | null; businessStage: BusinessStage;
  description: string | null; descriptionFr: string | null; categoryIds: string[];
  city: string; country: string; cityFr: string; countryFr: string;
  websiteUrl: string | null; socialLinks: BusinessSocialLink[]; email: string | null; phone: string | null;
}
export interface MemberBusinessEligibility { eligible: boolean; membershipStatus: string | null; annualFeePaid: boolean; feeCurrency: string | null }
export interface MemberBusinessCategory { id: string; name: string; nameFr: string | null }
export interface MemberBusinessesRepository {
  findForUser(userId: string): Promise<MemberBusiness[] | null>;
  eligibility(userId: string, year?: number): Promise<MemberBusinessEligibility>;
  categories(): Promise<MemberBusinessCategory[]>;
  saveForUser(userId: string, input: MemberBusinessInput, id?: string): Promise<MemberBusiness | null>;
}
