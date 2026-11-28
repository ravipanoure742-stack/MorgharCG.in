export type Language = 'hi' | 'en';

export type ListingModule = 'sale' | 'rent';

export type PropertyCategory =
  | 'house'
  | 'vacant_plot'
  | 'agriculture'
  | 'industrial'
  | 'shop_office';

export type AreaUnit =
  | 'sq_ft'
  | 'sq_yd'
  | 'sq_m'
  | 'decimal'
  | 'acre'
  | 'hectare'
  | 'kanal'
  | 'marla'
  | 'murabba';

export type RentPeriod = 'monthly' | 'quarterly' | 'yearly';

export type FurnishingStatus = 'unfurnished' | 'semi_furnished' | 'fully_furnished';

export type VerificationLevel = 'none' | 'basic' | 'detailed';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'approved_active'
  | 'rejected'
  | 'unlisted_by_user'
  | 'unlisted_by_company'
  | 'relist_requested';

export type UiRole = 'buyer' | 'seller';

export interface UserProfile {
  uid: string;
  name: string;
  mobile: string; // normalized 10-digit Indian mobile
  mobileVerified: boolean;
  email?: string;
  emailVerified?: boolean;
  consentAcceptedAt: string;
  activeUiRole: UiRole;
  isStaff: boolean;
  staffId?: string;
}

export interface DistrictMaster {
  id: string;
  nameEn: string;
  nameHi: string;
  aliases: string[];
  tehsils: string[];
  blocks: string[];
  majorLocalities: string[];
  industrialEstates: string[];
}

export interface MediaAssetRef {
  id: string;
  label: string;
  kind: 'public_photo' | 'public_property_video' | 'private_surroundings_video' | 'private_document';
  uploadedAt: string;
  fileSizeLabel: string;
  metadataStripped: boolean;
  status: 'ready' | 'pending_moderation' | 'approved' | 'rejected';
  dataUrl?: string;
  mimeType?: string;
}

export interface ListingRevision {
  revisionId: string;
  versionNumber: number;
  updatedAt: string;
  titleEn: string;
  titleHi: string;
  category: PropertyCategory;
  // Location (broad locality is public; exact identifiers live in privateData)
  districtId: string;
  tehsil: string;
  developmentBlock: string;
  panchayatOrBody: string;
  townOrVillage: string;
  colonyOrSector: string;
  industrialEstate?: string;
  missingLocalityFlag?: boolean;
  missingLocalityText?: string;
  // Area (preserved original value + unit; normalized computed for search)
  areaValue: number;
  areaUnit: AreaUnit;
  normalizedSqYd: number;
  normalizedSqFt: number;
  // Pricing (strictly separated for Sale vs Rent)
  salePriceInr?: number; // Total asking demand for sale
  rentAmountInr?: number;
  rentPeriod?: RentPeriod;
  monthlyEquivalentRentInr?: number;
  availabilityDate?: string;
  availableUnitDesc?: string;
  depositAmountInr?: number;
  depositRefundStatus?: string;
  maintenanceIncluded?: 'included' | 'separate' | 'not_applicable';
  maintenanceMonthlyInr?: number;
  utilitiesNote?: string;
  furnishing?: FurnishingStatus;
  agreementTermsNote?: string;
  // Category-specific public attributes
  rooms?: number;
  bathrooms?: number;
  roadAccess?: string;
  electricityStatus?: string;
  irrigationSource?: string; // agriculture
  permittedIndustrialUse?: string; // industrial (proposed use is not proof of permission)
  descriptionEn: string;
  descriptionHi: string;
  visualVariant: number;
  // Media references bound to this revision
  media: MediaAssetRef[];
}

export interface PrivateListingDetails {
  actualOwnerName: string;
  submitterName: string;
  submitterRelationship: 'self_owner' | 'family_member' | 'authorized_representative' | 'broker_partner';
  primaryMobile: string;
  alternateMobile?: string;
  alternateVerifiedByTeam: boolean;
  // Exact identifiers strictly hidden from public search/details/URL/SEO
  exactPlotOrUnitNo: string;
  khasraOrRevenueId?: string;
  exactAddressNote: string;
  internalStaffNotes: string[];
}

export interface VerificationRecord {
  level: VerificationLevel;
  verifiedAt?: string;
  reviewerName?: string;
  publicScopeEn: string;
  publicScopeHi: string;
  submitterCallCompleted: boolean;
  // Required for Detailed Expert Verification (kept private)
  privateExpertRef?: {
    expertName: string;
    reportReferenceNo: string;
    reportDate: string;
    findings: string;
    limitations: string;
  };
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  reason?: string;
}

export interface PropertyListing {
  publicId: string; // Permanent public ID e.g. MGCG-S-1001 or MGCG-R-2001
  module: ListingModule;
  submitterUid: string;
  status: ListingStatus;
  createdAt: string;
  approvedRevision: ListingRevision | null; // Live public snapshot
  pendingRevision: ListingRevision | null; // Initial submission or edit review candidate
  verification: VerificationRecord;
  privateData: PrivateListingDetails;
  unlistReason?: string;
  unlistCustomText?: string;
  unlistedBy?: 'user' | 'company';
  unlistedAt?: string;
  auditLog: AuditEntry[];
}

export interface BuyerInterestRecord {
  id: string;
  listingPublicId: string;
  listingTitle: string;
  listingModule: ListingModule;
  buyerUid: string;
  buyerName: string;
  buyerMobile: string;
  state: 'interested' | 'non_interested';
  createdAt: string;
  interestedAt?: string;
  // Staff follow-up (only exists when state === 'interested')
  followUpStatus: 'not_yet_contacted' | 'contacted';
  privateConversationNotes: string[];
}

export interface DuplicateCase {
  id: string;
  listingIdA: string;
  listingIdB: string;
  matchType: 'clear_candidate' | 'uncertain_match';
  overlapBasis: string;
  samePhoneOnly: boolean; // Rule: same phone alone is NOT property identity
  status: 'open' | 'resolved';
  resolutionDecision?: string;
  resolutionReason?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface FeeLedgerRecord {
  id: string;
  listingPublicId: string;
  module: ListingModule;
  districtName: string;
  agreedAmountInr: number; // Final agreed net sale price OR final agreed monthly-equivalent rent
  rentPeriodNote?: string;
  payerLabel: string;
  basisDescription: string;
  dueEvent: string;
  feeAmountInr: number;
  collectedAmountInr: number;
  status: 'pending' | 'partially_collected' | 'collected';
  recordedAt: string;
}

export interface AppNotification {
  id: string;
  recipientRole: 'buyer' | 'seller' | 'staff';
  recipientUid?: string;
  titleEn: string;
  titleHi: string;
  messageEn: string;
  messageHi: string;
  listingPublicId?: string;
  createdAt: string;
  read: boolean;
}

export interface UpiPaymentConfig {
  upiId: string;
  payeeName: string;
  customQrDataUrl?: string;
  instructionsHi?: string;
  instructionsEn?: string;
  updatedAt?: string;
}

export interface UpiPaymentSubmission {
  id: string;
  listingPublicId: string;
  module: ListingModule;
  payerRole: 'buyer' | 'seller' | 'landlord' | 'tenant';
  payerName: string;
  payerMobile: string;
  amountInr: number;
  utrNumber: string;
  submittedAt: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  staffNote?: string;
}

