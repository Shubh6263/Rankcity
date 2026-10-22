import { Business, Campaign, Category, LocationHierarchy } from '@/types';

export interface PlatformConfig {
  maxSponsoredPositions: number; // default: 3
  campaignDurationDays: number; // default: 30 (monthly)
  defaultMinBidPaise: number; // default: 1000 (₹10.00)
  defaultBidIncrementPaise: number; // default: 100 (₹1.00)
  defaultIncrementPaise: number; // alias for backward compatibility
  platformCommissionPercent: number; // default: 15
  gstPercent: number; // default: 18
  organicPageSize: number; // default: 20
  instantOutbidAlerts: boolean; // default: true
  maintenanceMode: boolean; // default: false
}

export interface OrganicRankingFactors {
  relevanceScore: number; // 0 to 30
  locationScore: number; // 0 to 25
  ratingScore: number; // 0 to 20
  reviewQualityScore: number; // 0 to 10
  verificationScore: number; // 0 to 10
  profileCompletenessScore: number; // 0 to 10
}

export interface OrganicRankingResult {
  business: Business;
  score: number;
  factors: OrganicRankingFactors;
}

export interface SponsoredPlacement {
  campaignId: string;
  businessId: string;
  business: Business;
  sponsoredRank: number; // 1, 2, or 3
  label: 'Sponsored #1' | 'Sponsored #2' | 'Sponsored #3';
  effectiveBidPaise: number; // Second-price charged
  publisherId: string;
  // NOTE: maxBidPaise is intentionally omitted in public/competitor outputs to preserve bid privacy (Req 8)
  ownerMaxBidPaise?: number; // ONLY populated if requester is the campaign owner or admin
}

export interface SearchAndRankingContext {
  query?: string;
  categorySlug?: string;
  categoryId?: string;
  locationSlug?: string;
  locationId?: string;
  subcategorySlug?: string;
  subcategoryId?: string;
  city?: string;
  locality?: string;
  userCoords?: { latitude: number; longitude: number };
  page?: number;
  pageSize?: number;
  requesterUserId?: string;
  requesterIsAdmin?: boolean;
}

export interface PaginatedOrganicResults {
  items: Business[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export interface SearchAndRankingResponse {
  category?: Category;
  subcategory?: { id: string; name: string; slug: string };
  location?: LocationHierarchy;
  sponsored: SponsoredPlacement[]; // Up to 3, unfilled slots omitted (Req 3, 4, 11)
  organic: PaginatedOrganicResults; // 20 per page, pagination/load more (Req 5)
  totalSponsored: number;
  totalOrganic: number;
  config: {
    maxSponsoredPositions: number;
    campaignDurationDays: number;
    minBidPaise: number;
    bidIncrementPaise: number;
    organicPageSize: number;
  };
}
