import { PlatformConfig } from '../ranking/types';

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  maxSponsoredPositions: 3, // Requirements: up to 3 sponsored positions
  campaignDurationDays: 30, // Monthly campaign duration
  defaultMinBidPaise: 1000, // ₹10.00 base floor
  defaultBidIncrementPaise: 100, // ₹1.00 minimum increment
  defaultIncrementPaise: 100, // alias for backward compatibility
  platformCommissionPercent: 15, // 15% platform fee
  gstPercent: 18, // 18% GST
  organicPageSize: 20, // 20 results per page for organic listings
  instantOutbidAlerts: true,
  maintenanceMode: false,
};

export interface CampaignBillingCalculation {
  baseBidPaise: number;
  platformFeePaise: number;
  gstPaise: number;
  totalAmountPaise: number;
  durationDays: number;
}

/**
 * Calculates platform fee, GST, and total payable amount for a campaign.
 * Billing rules:
 * - platformFee = round(baseBidPaise * commissionPercent / 100)
 * - gst = round(platformFee * gstPercent / 100)
 * - total = baseBidPaise + platformFee + gst
 * (Or direct base bid for wallet holds)
 */
export function calculateCampaignBilling(
  baseBidPaise: number,
  config: Partial<PlatformConfig> = {}
): CampaignBillingCalculation {
  const commission = config.platformCommissionPercent ?? DEFAULT_PLATFORM_CONFIG.platformCommissionPercent;
  const gstRate = config.gstPercent ?? DEFAULT_PLATFORM_CONFIG.gstPercent;
  const duration = config.campaignDurationDays ?? DEFAULT_PLATFORM_CONFIG.campaignDurationDays;

  const platformFeePaise = Math.round((baseBidPaise * commission) / 100);
  const gstPaise = Math.round((platformFeePaise * gstRate) / 100);
  const totalAmountPaise = baseBidPaise + platformFeePaise + gstPaise;

  return {
    baseBidPaise,
    platformFeePaise,
    gstPaise,
    totalAmountPaise,
    durationDays: duration,
  };
}

/**
 * Validates platform configuration parameters.
 */
export function validatePlatformConfig(updates: Partial<PlatformConfig>): { valid: boolean; error?: string } {
  if (updates.maxSponsoredPositions !== undefined) {
    if (typeof updates.maxSponsoredPositions !== 'number' || updates.maxSponsoredPositions < 1 || updates.maxSponsoredPositions > 10) {
      return { valid: false, error: 'maxSponsoredPositions must be between 1 and 10' };
    }
  }

  if (updates.campaignDurationDays !== undefined) {
    if (typeof updates.campaignDurationDays !== 'number' || updates.campaignDurationDays < 1 || updates.campaignDurationDays > 365) {
      return { valid: false, error: 'campaignDurationDays must be between 1 and 365' };
    }
  }

  if (updates.defaultMinBidPaise !== undefined) {
    if (typeof updates.defaultMinBidPaise !== 'number' || updates.defaultMinBidPaise < 100) {
      return { valid: false, error: 'defaultMinBidPaise must be at least 100 paise (₹1)' };
    }
  }

  const inc = updates.defaultBidIncrementPaise ?? updates.defaultIncrementPaise;
  if (inc !== undefined) {
    if (typeof inc !== 'number' || inc < 10) {
      return { valid: false, error: 'defaultBidIncrementPaise must be at least 10 paise' };
    }
  }

  if (updates.platformCommissionPercent !== undefined) {
    if (typeof updates.platformCommissionPercent !== 'number' || updates.platformCommissionPercent < 0 || updates.platformCommissionPercent > 100) {
      return { valid: false, error: 'platformCommissionPercent must be between 0 and 100' };
    }
  }

  if (updates.gstPercent !== undefined) {
    if (typeof updates.gstPercent !== 'number' || updates.gstPercent < 0 || updates.gstPercent > 50) {
      return { valid: false, error: 'gstPercent must be between 0 and 50' };
    }
  }

  if (updates.organicPageSize !== undefined) {
    if (typeof updates.organicPageSize !== 'number' || updates.organicPageSize < 1 || updates.organicPageSize > 100) {
      return { valid: false, error: 'organicPageSize must be between 1 and 100' };
    }
  }

  return { valid: true };
}
