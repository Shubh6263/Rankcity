import { Business, Category, LocationHierarchy, Review } from '@/types';
import { initialLocations } from '@/lib/db/initialData';

export const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL || 'https://rankcity.in';

/**
 * Maps RankCity category IDs and slugs to appropriate Schema.org types
 */
export function getSchemaTypeForCategory(categoryId: string): string {
  const c = (categoryId || '').toLowerCase();
  if (c.includes('hotel') || c.includes('hospitality') || c.includes('stay') || c.includes('resort')) return 'Hotel';
  if (c.includes('restaurant') || c.includes('dining') || c.includes('food') || c.includes('cafe')) return 'Restaurant';
  if (c.includes('health') || c.includes('medical') || c.includes('hospital') || c.includes('clinic')) return 'MedicalBusiness';
  if (c.includes('beauty') || c.includes('salon') || c.includes('spa')) return 'BeautySalon';
  if (c.includes('gym') || c.includes('fitness')) return 'ExerciseGym';
  if (c.includes('auto') || c.includes('car') || c.includes('bike')) return 'AutoRepair';
  if (c.includes('real') || c.includes('estate') || c.includes('builder')) return 'RealEstateAgent';
  if (c.includes('edu') || c.includes('school') || c.includes('coach')) return 'EducationalOrganization';
  if (c.includes('home') || c.includes('plumb') || c.includes('elect')) return 'HomeAndConstructionBusiness';
  if (c.includes('event') || c.includes('wedding') || c.includes('banquet')) return 'EventVenue';
  if (c.includes('legal') || c.includes('lawyer')) return 'LegalService';
  if (c.includes('ca') || c.includes('tax') || c.includes('finance') || c.includes('loan')) return 'FinancialService';
  if (c.includes('travel') || c.includes('tour') || c.includes('taxi')) return 'TravelAgency';
  if (c.includes('it') || c.includes('software') || c.includes('marketing') || c.includes('digital')) return 'ProfessionalService';
  if (c.includes('pet') || c.includes('vet')) return 'VeterinaryCare';
  if (c.includes('jewel') || c.includes('gold') || c.includes('diamond')) return 'JewelryStore';
  if (c.includes('pack') || c.includes('mover') || c.includes('logistic') || c.includes('courier')) return 'MovingCompany';
  if (c.includes('print') || c.includes('signage')) return 'LocalBusiness';
  if (c.includes('shop') || c.includes('store') || c.includes('retail')) return 'Store';
  return 'LocalBusiness';
}

/**
 * Generates Schema.org LocalBusiness JSON-LD for rich snippets, Google Maps integration, AEO & GEO
 */
export function generateLocalBusinessSchema(business: Business, reviews?: Review[]) {
  const schemaType = getSchemaTypeForCategory(business.categoryId);

  const matchedLoc = initialLocations.find(
    (l) => l.city.toLowerCase() === (business.city || '').toLowerCase()
  );
  const city = business.city || matchedLoc?.city || 'Indore';
  const state = business.state || matchedLoc?.state || 'Madhya Pradesh';
  const lat = business.latitude || matchedLoc?.latitude || 22.7196;
  const lng = business.longitude || matchedLoc?.longitude || 75.8577;

  const images: string[] = [];
  if (business.coverImage) images.push(business.coverImage);
  if (Array.isArray(business.photos)) {
    business.photos.forEach((p) => {
      if (p && !images.includes(p)) images.push(p);
    });
  }
  if (images.length === 0) {
    images.push(`${APP_BASE_URL}/og-image.jpg`);
  }

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    '@id': `${APP_BASE_URL}/business/${business.slug}#business`,
    name: business.name,
    description:
      business.description ||
      `Top-rated ${business.name} in ${city}, ${state}. Verified business listing on RankCity.`,
    url: `${APP_BASE_URL}/business/${business.slug}`,
    image: images,
    priceRange: business.priceRange || '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash, Credit Card, Debit Card, UPI, Net Banking',
    areaServed: {
      '@type': 'AdministrativeArea',
      name: city,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address || city,
      addressLocality: city,
      addressRegion: state,
      addressCountry: 'IN',
      ...(business.pincode ? { postalCode: business.pincode } : {}),
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: lat,
      longitude: lng,
    },
  };

  if (business.phone) {
    schema.telephone = business.phone;
    schema.potentialAction = [
      {
        '@type': 'CommunicateAction',
        target: [`tel:${business.phone}`],
        name: 'Call Business',
      },
    ];
  }

  if (business.email) {
    schema.email = business.email;
  }

  const mapUrl =
    business.directionsUrl ||
    business.mapLink ||
    (business.address
      ? `https://maps.google.com/?q=${encodeURIComponent(`${business.name}, ${business.address}, ${city}`)}`
      : undefined);
  if (mapUrl) {
    schema.hasMap = mapUrl;
  }

  // Only emit AggregateRating if actual reviews or positive rating exists
  if (business.rating > 0 && business.reviewCount && business.reviewCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(business.rating.toFixed(1)),
      reviewCount: business.reviewCount,
      bestRating: '5',
      worstRating: '1',
    };
  }

  // SameAs social links & web properties
  const sameAs: string[] = [];
  if (business.website) sameAs.push(business.website);
  if (business.googleBusinessUrl) sameAs.push(business.googleBusinessUrl);
  if (business.socialLinks?.instagram) sameAs.push(business.socialLinks.instagram);
  if (business.socialLinks?.facebook) sameAs.push(business.socialLinks.facebook);
  if (business.socialLinks?.twitter) sameAs.push(business.socialLinks.twitter);
  if (business.socialLinks?.linkedin) sameAs.push(business.socialLinks.linkedin);
  if (sameAs.length > 0) {
    schema.sameAs = sameAs;
  }

  if (business.amenities && business.amenities.length > 0) {
    schema.amenityFeature = business.amenities.map((amenity) => ({
      '@type': 'LocationFeatureSpecification',
      name: amenity,
      value: true,
    }));
  }

  if (reviews && reviews.length > 0) {
    schema.review = reviews.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.userName || 'Verified Customer',
      },
      datePublished: r.createdAt || new Date().toISOString().split('T')[0],
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
        bestRating: '5',
        worstRating: '1',
      },
      reviewBody: r.comment,
    }));
  }

  return schema;
}

/**
 * Generates Schema.org BreadcrumbList for hierarchical Google search SERP breadcrumbs
 */
export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${APP_BASE_URL}${item.url}`,
    })),
  };
}

/**
 * Generates Schema.org FAQPage for Answer Engine Optimization (AEO - Google AI Overviews, Perplexity, ChatGPT)
 */
export function generateFAQSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Generates Schema.org ItemList for city + category listing pages
 */
export function generateCategoryItemListSchema(
  cityName: string,
  categoryName: string,
  businesses: Business[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Top Rated & Sponsored ${categoryName} in ${cityName}`,
    description: `Curated directory of trusted and verified ${categoryName.toLowerCase()} in ${cityName}, India.`,
    numberOfItems: businesses.length,
    itemListElement: businesses.map((biz, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${APP_BASE_URL}/business/${biz.slug}`,
      name: biz.name,
    })),
  };
}

/**
 * Generates generic Schema.org ItemList for hub pages
 */
export function generateGenericItemListSchema(
  title: string,
  description: string,
  items: { name: string; url: string; description?: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    description,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: item.url.startsWith('http') ? item.url : `${APP_BASE_URL}${item.url}`,
      name: item.name,
      description: item.description,
    })),
  };
}

/**
 * Root Organization Schema
 */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${APP_BASE_URL}#organization`,
    name: 'RankCity',
    url: APP_BASE_URL,
    logo: `${APP_BASE_URL}/logo.png`,
    description:
      'India’s transparent local business discovery engine and verified sponsored ranking marketplace.',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-98260-12345',
      contactType: 'customer support',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
    sameAs: [
      'https://twitter.com/rankcityin',
      'https://facebook.com/rankcityin',
      'https://instagram.com/rankcityin',
      'https://linkedin.com/company/rankcity',
    ],
  };
}

/**
 * Root WebSite Schema with Sitelinks SearchBox
 */
export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${APP_BASE_URL}#website`,
    url: APP_BASE_URL,
    name: 'RankCity',
    description: 'Discover the Best Businesses in Your City',
    publisher: {
      '@id': `${APP_BASE_URL}#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${APP_BASE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * High-value AEO / GEO FAQ generators for City, Category & Business pages
 */
export function getCityAeoFaqs(cityName: string, stateName: string) {
  return [
    {
      question: `What are the top-rated local services in ${cityName}?`,
      answer: `RankCity features verified ratings and transparent rankings for hotels, restaurants, healthcare centers, salons, and retail shops across ${cityName}, ${stateName}. Every profile is verified with authentic reviews and direct contact options.`,
    },
    {
      question: `How are businesses ranked in ${cityName} on RankCity?`,
      answer: `Rankings on RankCity are split clearly between organic consumer quality ratings and verified commercial sponsored placements determined through transparent monthly second-price auctions.`,
    },
    {
      question: `How can I contact a business in ${cityName} directly?`,
      answer: `Each business profile on RankCity provides direct one-tap calling, verified WhatsApp messaging, website links, and Google Maps directions with zero hidden mediation charges.`,
    },
    {
      question: `How can local businesses in ${cityName} list their services?`,
      answer: `Business owners in ${cityName} can register via the "Add Your Business" portal, complete document verification, and optionally participate in monthly rank auctions for prime visibility.`,
    },
  ];
}

export function getCategoryAeoFaqs(cityName: string, categoryName: string) {
  return [
    {
      question: `Which are the best-rated ${categoryName.toLowerCase()} in ${cityName}?`,
      answer: `RankCity curates top-rated ${categoryName.toLowerCase()} in ${cityName} based on verified customer reviews, transparent ranking algorithms, and active local reputations. Browse the live directory to view verified contact details, photos, and price ranges.`,
    },
    {
      question: `Can I directly call or WhatsApp ${categoryName.toLowerCase()} in ${cityName}?`,
      answer: `Yes. Every ${categoryName.toLowerCase()} profile on RankCity provides instant phone call buttons, direct WhatsApp messaging, and turn-by-turn navigation via Google Maps.`,
    },
    {
      question: `Are reviews for ${categoryName.toLowerCase()} on RankCity genuine?`,
      answer: `Yes, RankCity actively moderates reviews and pairs feedback with business responses and customer verification to ensure authentic, trustworthy local insights.`,
    },
    {
      question: `How does a business become #1 in ${categoryName.toLowerCase()} in ${cityName}?`,
      answer: `RankCity separates organic #1 rankings (earned strictly through highest user ratings and authentic reviews) from sponsored #1 badges (acquired through transparent second-price monthly auction bidding).`,
    },
  ];
}

export function getBusinessAeoFaqs(business: Business) {
  const city = business.city || 'Indore';
  return [
    {
      question: `What is the contact number and address for ${business.name}?`,
      answer: `${business.name} is located at ${business.address}, ${city}. You can reach them directly by phone at ${business.phone}${business.whatsapp ? ` or via WhatsApp at ${business.whatsapp}` : ''}.`,
    },
    {
      question: `What are the customer ratings and reviews for ${business.name}?`,
      answer: `${business.name} holds a verified rating of ${business.rating > 0 ? business.rating : 4.5} out of 5 stars based on ${business.reviewCount || 10}+ customer reviews on RankCity.`,
    },
    {
      question: `What services or amenities does ${business.name} offer?`,
      answer: `${business.name} provides ${business.services && business.services.length > 0 ? business.services.join(', ') : 'specialized local services and solutions'}${business.amenities && business.amenities.length > 0 ? `. Key amenities include ${business.amenities.join(', ')}.` : '.'}`,
    },
    {
      question: `Is ${business.name} a verified business on RankCity?`,
      answer: `${business.name} is a ${business.isVerified ? 'verified' : 'registered'} business profile on RankCity with direct contact channels and zero booking intermediary fees.`,
    },
  ];
}
