import { Business, Review } from '@/types';
import { OrganicRankingFactors, OrganicRankingResult, PaginatedOrganicResults, SearchAndRankingContext } from './types';

/**
 * Calculates distance in kilometers between two geo-coordinates using the Haversine formula.
 */
export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculate organic profile completeness score (0 to 10 points)
 */
export function calculateProfileCompletenessScore(business: Business): number {
  let score = 0;
  const photosCount = (business.photos?.length || 0) + (business.coverImage ? 1 : 0);
  if (photosCount >= 3) score += 2;
  else if (photosCount >= 1) score += 1;

  if (business.phone && (business.whatsapp || business.whatsappEnabled)) score += 2;
  else if (business.phone) score += 1;

  if (business.address && (business.locality || business.city)) score += 2;
  else if (business.address) score += 1;

  if (business.openingHours || (business.weeklyHours && Object.keys(business.weeklyHours).length > 0)) score += 1;
  if (business.website || business.directionsUrl || business.mapLink) score += 1;

  const servicesCount = (business.services?.length || 0) + (business.amenities?.length || 0);
  if (servicesCount >= 3) score += 2;
  else if (servicesCount >= 1) score += 1;

  return Math.min(10, Math.round(score * 10) / 10);
}

/**
 * Calculate organic rating score using Bayesian weighting (0 to 20 points)
 * Ensures large authentic review counts rank fairly against low-volume 5-star ratings.
 */
export function calculateRatingScore(business: Business): number {
  const rating = Number(business.rating) || 0;
  const count = Number(business.reviewCount) || 0;
  if (rating <= 0 || count <= 0) return 0;

  const priorMean = 3.8;
  const priorWeight = 5;
  const bayesianRating = (rating * count + priorMean * priorWeight) / (count + priorWeight);

  // Scaled to 0..20 points
  const score = (bayesianRating / 5) * 20;
  return Math.min(20, Math.max(0, Math.round(score * 10) / 10));
}

/**
 * Calculate review quality score (0 to 10 points)
 */
export function calculateReviewQualityScore(business: Business, reviews: Review[] = []): number {
  const count = Number(business.reviewCount) || 0;
  if (count <= 0) return 0;

  // Volume score (0 to 6 points based on log10 of reviews)
  const volumeScore = Math.min(6, Math.log10(count + 1) * 2.2);

  // Business owner responsiveness & review depth (0 to 4 points)
  const bizReviews = reviews.filter((r) => r.businessId === business.id && r.status === 'approved');
  let engagementScore = 0;
  if (bizReviews.length > 0) {
    const hasReplies = bizReviews.some((r) => !!r.reply?.text);
    const hasLongFeedback = bizReviews.some((r) => r.comment && r.comment.length > 40);
    if (hasReplies) engagementScore += 2;
    if (hasLongFeedback) engagementScore += 2;
  } else if (count >= 10) {
    engagementScore += 2; // Baseline engagement for established business
  }

  return Math.min(10, Math.round((volumeScore + engagementScore) * 10) / 10);
}

/**
 * Calculate location relevance score (0 to 25 points)
 */
export function calculateLocationScore(
  business: Business,
  context: SearchAndRankingContext
): number {
  // If GPS coordinates are provided and business has lat/lon, use distance decay
  if (
    context.userCoords &&
    typeof business.latitude === 'number' &&
    typeof business.longitude === 'number'
  ) {
    const distKm = haversineDistanceKm(
      context.userCoords.latitude,
      context.userCoords.longitude,
      business.latitude,
      business.longitude
    );
    // 0km -> 25pts, 5km -> 17.5pts, 15km -> 2.5pts, >=17km -> 0pts
    return Math.max(0, Math.min(25, Math.round((25 - distKm * 1.5) * 10) / 10));
  }

  // Locality matching (highest granularity)
  const targetLocality = (context.locality || '').toLowerCase().trim();
  const bizLocality = (business.locality || '').toLowerCase().trim();
  if (targetLocality && bizLocality && (bizLocality === targetLocality || bizLocality.includes(targetLocality) || targetLocality.includes(bizLocality))) {
    return 25;
  }

  // City matching
  const targetCity = (context.city || context.locationSlug || '').toLowerCase().trim();
  const bizCity = (business.city || '').toLowerCase().trim();
  if (targetCity && bizCity) {
    const cleanTarget = targetCity.replace(/[^a-z0-9]/g, '');
    const cleanBiz = bizCity.replace(/[^a-z0-9]/g, '');
    if (cleanTarget === cleanBiz || cleanTarget.includes(cleanBiz) || cleanBiz.includes(cleanTarget)) {
      return 18;
    }
  }

  // State or locationId fallback
  if (context.locationId && business.locationId === context.locationId) {
    return 15;
  }

  return 5;
}

/**
 * Calculate text & category relevance score (0 to 30 points)
 */
export function calculateRelevanceScore(
  business: Business,
  context: SearchAndRankingContext
): number {
  let score = 0;

  // Category matching (15 points)
  if (context.categoryId && business.categoryId === context.categoryId) {
    score += 15;
  } else if (context.categorySlug) {
    const cleanCat = context.categorySlug.toLowerCase().replace(/[^a-z0-9]/g, '');
    const bCat = (business.categoryId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleanCat && (bCat.includes(cleanCat) || cleanCat.includes(bCat))) {
      score += 15;
    }
  } else {
    score += 10; // General browse
  }

  // Subcategory matching (5 points)
  if (context.subcategoryId && business.subcategoryId === context.subcategoryId) {
    score += 5;
  }

  // Query keyword matching (10 points)
  const q = (context.query || '').toLowerCase().trim();
  if (q) {
    const bName = (business.name || '').toLowerCase();
    const bDesc = (business.description || '').toLowerCase();
    const bServices = (business.services || []).map((s) => s.toLowerCase());

    if (bName.includes(q)) {
      score += 10;
    } else if (bServices.some((s) => s.includes(q))) {
      score += 8;
    } else if (bDesc.includes(q)) {
      score += 5;
    }
  } else {
    score += 10; // Full relevance when query is empty
  }

  return Math.min(30, Math.round(score * 10) / 10);
}

/**
 * Calculate verification score (0 to 10 points)
 */
export function calculateVerificationScore(business: Business): number {
  if (business.isVerified || business.verificationStatus === 'verified') {
    return 10;
  }
  if (business.verificationStatus === 'pending') {
    return 3;
  }
  return 0;
}

/**
 * Comprehensive Independent Organic Ranking Score Calculator
 * CRITICAL RULE: Sponsored bids and campaigns DO NOT influence this score.
 */
export function calculateOrganicScore(
  business: Business,
  context: SearchAndRankingContext,
  reviews: Review[] = []
): OrganicRankingResult {
  const relevanceScore = calculateRelevanceScore(business, context);
  const locationScore = calculateLocationScore(business, context);
  const ratingScore = calculateRatingScore(business);
  const reviewQualityScore = calculateReviewQualityScore(business, reviews);
  const verificationScore = calculateVerificationScore(business);
  const profileCompletenessScore = calculateProfileCompletenessScore(business);

  const totalScore = Math.round(
    (relevanceScore +
      locationScore +
      ratingScore +
      reviewQualityScore +
      verificationScore +
      profileCompletenessScore) *
      10
  ) / 10;

  return {
    business,
    score: totalScore,
    factors: {
      relevanceScore,
      locationScore,
      ratingScore,
      reviewQualityScore,
      verificationScore,
      profileCompletenessScore,
    },
  };
}

/**
 * Filters approved businesses and sorts them by independent organic score.
 * Free listings remain completely eligible without any mandatory payments.
 */
export function rankOrganicBusinesses(
  businesses: Business[],
  context: SearchAndRankingContext,
  reviews: Review[] = [],
  pageSize: number = 20
): PaginatedOrganicResults {
  const page = Math.max(1, context.page || 1);
  const resolvedPageSize = Math.max(1, context.pageSize || pageSize);

  // Filter businesses: must be approved and not suspended
  const eligibleBusinesses = businesses.filter((b) => {
    const isApproved = b.status === 'approved' && !b.isSuspended;
    if (!isApproved) return false;

    // Category filter if present
    if (context.categoryId && b.categoryId !== context.categoryId) {
      return false;
    }

    // City filter if present
    if (context.city) {
      const cleanTarget = context.city.toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanBiz = (b.city || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanTarget && cleanBiz && cleanTarget !== cleanBiz && !cleanBiz.includes(cleanTarget) && !cleanTarget.includes(cleanBiz)) {
        return false;
      }
    }

    // Query filter if present
    if (context.query && context.query.trim().length > 0) {
      const q = context.query.toLowerCase().trim();
      const inName = (b.name || '').toLowerCase().includes(q);
      const inDesc = (b.description || '').toLowerCase().includes(q);
      const inLoc = (b.locality || '').toLowerCase().includes(q);
      const inCity = (b.city || '').toLowerCase().includes(q);
      const inServ = (b.services || []).some((s) => s.toLowerCase().includes(q));
      if (!inName && !inDesc && !inLoc && !inCity && !inServ) {
        return false;
      }
    }

    return true;
  });

  // Calculate scores independently
  const scored = eligibleBusinesses.map((b) => calculateOrganicScore(b, context, reviews));

  // Sort descending by total organic score, then by review count, then by creation date
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const countDiff = (b.business.reviewCount || 0) - (a.business.reviewCount || 0);
    if (countDiff !== 0) return countDiff;
    return new Date(b.business.createdAt).getTime() - new Date(a.business.createdAt).getTime();
  });

  const total = scored.length;
  const totalPages = Math.ceil(total / resolvedPageSize);
  const startIndex = (page - 1) * resolvedPageSize;
  const paginatedItems = scored.slice(startIndex, startIndex + resolvedPageSize).map((s) => s.business);

  return {
    items: paginatedItems,
    total,
    page,
    pageSize: resolvedPageSize,
    totalPages,
    hasMore: page < totalPages,
  };
}
