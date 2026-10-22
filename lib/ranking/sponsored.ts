import { Campaign, Business, Category } from '@/types';
import { SponsoredPlacement, SearchAndRankingContext, PlatformConfig } from './types';
import { DEFAULT_PLATFORM_CONFIG } from '../billing/config';

export interface AuctionRecalculationResult {
  categoryId: string;
  locationId: string;
  subcategoryId?: string;
  activePlacements: Campaign[];
  outbidCampaigns: Campaign[];
  unfilledSlots: number;
}

/**
 * Validates whether a campaign is strictly eligible to compete in sponsored placement.
 * Rules:
 * 1. Campaign status must be 'ACTIVE' or 'active' (payment confirmed)
 * 2. Campaign must not be expired (endDate >= now)
 * 3. The associated business must exist, be approved, and not suspended
 */
export function isCampaignEligibleForPlacement(
  campaign: Campaign,
  businesses: Business[],
  now: number = Date.now()
): boolean {
  const isEligibleStatus =
    campaign.status === 'ACTIVE' ||
    campaign.status === 'active' ||
    campaign.status === 'OUTBID';
  if (!isEligibleStatus) return false;

  const notExpired = !campaign.endDate || new Date(campaign.endDate).getTime() >= now;
  if (!notExpired) return false;

  const targetBizId = campaign.businessId || campaign.websiteId;
  const business = businesses.find((b) => b.id === targetBizId);
  if (!business || business.status !== 'approved' || business.isSuspended) {
    return false;
  }

  return true;
}

/**
 * Calculates Vickrey (Generalized Second-Price) auction ranking and pricing for a cluster.
 * Returns sorted active campaigns with ranks and effective second-prices assigned.
 */
export function recalculateAuctionRankings(
  campaigns: Campaign[],
  businesses: Business[],
  options: {
    categoryId: string;
    locationId: string;
    subcategoryId?: string;
    minBidPaise?: number;
    bidIncrementPaise?: number;
    maxSponsoredPositions?: number;
    now?: number;
  }
): AuctionRecalculationResult {
  const now = options.now ?? Date.now();
  const minBidPaise = options.minBidPaise ?? DEFAULT_PLATFORM_CONFIG.defaultMinBidPaise;
  const incrementPaise = options.bidIncrementPaise ?? DEFAULT_PLATFORM_CONFIG.defaultBidIncrementPaise;
  const maxPositions = options.maxSponsoredPositions ?? DEFAULT_PLATFORM_CONFIG.maxSponsoredPositions;

  // Filter candidates matching this category and location cluster
  const matched = campaigns.filter((c) => {
    const matchCat = c.categoryId === options.categoryId;
    const matchSub = options.subcategoryId ? c.subcategoryId === options.subcategoryId : true;
    const matchLoc = options.locationId ? c.locationId === options.locationId : true;
    const isEligible = isCampaignEligibleForPlacement(c, businesses, now);
    return matchCat && matchSub && matchLoc && isEligible;
  });

  // Sort candidates: highest willingness to pay (maxBidPaise) wins.
  // Tie-breakers: earlier creation date (first-come advantage), then deterministic campaign ID.
  matched.sort((a, b) => {
    if (b.maxBidPaise !== a.maxBidPaise) {
      return b.maxBidPaise - a.maxBidPaise;
    }
    const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return a.id.localeCompare(b.id);
  });

  const activePlacements: Campaign[] = [];
  const outbidCampaigns: Campaign[] = [];

  // Assign ranks and generalized second-price
  for (let i = 0; i < matched.length; i++) {
    const current = matched[i];
    const rank = i + 1;
    current.currentRank = rank;

    if (rank <= maxPositions) {
      // Within sponsored slots (e.g. up to 3) - promoted or retained
      current.status = 'ACTIVE';
      if (i < matched.length - 1) {
        // Runner-up exists: effective price is runner-up max bid + increment
        const nextCompetitor = matched[i + 1];
        const secondPrice = nextCompetitor.maxBidPaise + incrementPaise;
        // Ensure effective price never exceeds max bid and never falls below base floor
        current.effectiveBidPaise = Math.max(minBidPaise, Math.min(current.maxBidPaise, secondPrice));
      } else {
        // Uncontested (or lowest bidder): pay the base floor
        current.effectiveBidPaise = minBidPaise;
      }
      current.updatedAt = new Date(now).toISOString();
      activePlacements.push(current);
    } else {
      // Exceeded max positions (outbid, in reserve queue)
      current.status = 'OUTBID';
      current.effectiveBidPaise = minBidPaise;
      current.updatedAt = new Date(now).toISOString();
      outbidCampaigns.push(current);
    }
  }

  const unfilledSlots = Math.max(0, maxPositions - activePlacements.length);

  return {
    categoryId: options.categoryId,
    locationId: options.locationId,
    subcategoryId: options.subcategoryId,
    activePlacements,
    outbidCampaigns,
    unfilledSlots,
  };
}

/**
 * Resolves up to 3 paid sponsored positions for search/category view.
 * CRITICAL PRIVACY RULE: Never exposes competitor max bids to the public or competitors.
 * CRITICAL RULE: Unfilled slots are omitted; no blank numbered slots are rendered to customers.
 * CRITICAL RULE: Only currently ACTIVE campaigns are displayed; OUTBID campaigns remain in reserve queue.
 */
export function getSponsoredPlacements(
  campaigns: Campaign[],
  businesses: Business[],
  context: SearchAndRankingContext,
  config: PlatformConfig = DEFAULT_PLATFORM_CONFIG
): SponsoredPlacement[] {
  const maxSlots = config.maxSponsoredPositions || 3;
  const now = Date.now();

  const eligible = campaigns.filter((c) => {
    if (context.categoryId && c.categoryId !== context.categoryId) return false;
    if (context.subcategoryId && c.subcategoryId !== context.subcategoryId) return false;
    if (context.locationId && c.locationId !== context.locationId) return false;
    // Only ACTIVE campaigns win placement; OUTBID campaigns remain in reserve queue
    const isActiveStatus = c.status === 'ACTIVE' || c.status === 'active';
    return isActiveStatus && isCampaignEligibleForPlacement(c, businesses, now);
  });

  // Sort by awarded currentRank (1, 2, 3...)
  eligible.sort((a, b) => a.currentRank - b.currentRank);

  const topEligible = eligible.slice(0, maxSlots);

  const placements: SponsoredPlacement[] = [];

  for (let idx = 0; idx < topEligible.length; idx++) {
    const camp = topEligible[idx];
    const rankNum = idx + 1; // 1, 2, or 3
    const label = `Sponsored #${rankNum}` as 'Sponsored #1' | 'Sponsored #2' | 'Sponsored #3';

    const targetBizId = camp.businessId || camp.websiteId;
    const business = businesses.find((b) => b.id === targetBizId);
    if (!business) continue;

    const isRequesterOwner = context.requesterUserId && camp.publisherId === context.requesterUserId;
    const isRequesterAdmin = !!context.requesterIsAdmin;

    placements.push({
      campaignId: camp.id,
      businessId: business.id,
      business,
      sponsoredRank: rankNum,
      label,
      effectiveBidPaise: camp.effectiveBidPaise,
      publisherId: camp.publisherId,
      // Only include maxBidPaise if requester is the campaign owner or admin
      ownerMaxBidPaise: (isRequesterOwner || isRequesterAdmin) ? camp.maxBidPaise : undefined,
    });
  }

  return placements;
}
