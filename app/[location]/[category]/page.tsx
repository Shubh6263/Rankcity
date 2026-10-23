import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { LocationHierarchy } from '@/types';
import {
  generateBreadcrumbSchema,
  generateCategoryItemListSchema,
  generateFAQSchema,
  getCategoryAeoFaqs,
  APP_BASE_URL,
} from '@/lib/seo/schema';
import { RankingBoardClient } from '@/components/rankings/RankingBoardClient';

interface LocationCategoryPageProps {
  params: Promise<{
    location: string;
    category: string;
  }>;
}

function resolveLocationRecord(slug: string): LocationHierarchy | null {
  const s = (slug || '').toLowerCase().trim();
  if (!s) return null;
  const found = db.locations.find(
    (l) =>
      l.slug.toLowerCase() === s ||
      l.city.toLowerCase() === s ||
      (s === 'delhi' && l.city.toLowerCase() === 'new delhi') ||
      (s === 'new-delhi' && l.city.toLowerCase() === 'new delhi')
  );
  if (found) return found;

  const formatted = s
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return db.locations.find((l) => l.city.toLowerCase() === formatted.toLowerCase()) || null;
}

function getLocationDisplayName(loc: LocationHierarchy): { displayName: string; cityName: string; stateName: string } {
  const isLocality = Boolean(loc.locality && loc.locality !== 'All Localities');
  const cityName = loc.city;
  const stateName = loc.state || 'India';
  const displayName = isLocality ? `${loc.locality}, ${loc.city}` : loc.city;
  return { displayName, cityName, stateName };
}

export async function generateMetadata({ params }: LocationCategoryPageProps): Promise<Metadata> {
  const { location: locationSlug, category: categorySlug } = await params;
  const loc = resolveLocationRecord(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);

  if (!loc || !category) {
    return {
      title: 'Directory Not Found | RankCity',
      description: 'The requested category or location directory was not found on RankCity.',
      robots: { index: false, follow: false },
    };
  }

  const { displayName, cityName, stateName } = getLocationDisplayName(loc);
  const catName = category.name;

  const title = `Top 10 Best ${catName} in ${displayName} (2025) - Verified Reviews & Price | RankCity`;
  const description = `Discover top-rated, verified ${catName.toLowerCase()} in ${displayName}, ${stateName}. Compare authentic ratings, customer reviews, contact numbers, price ranges, and direct WhatsApp booking on RankCity.`;

  return {
    title,
    description,
    keywords: [
      `best ${catName.toLowerCase()} in ${displayName}`,
      `top ${catName.toLowerCase()} ${displayName}`,
      `${displayName} ${catName.toLowerCase()} directory`,
      `${catName.toLowerCase()} near me ${displayName}`,
      `verified ${catName.toLowerCase()} in ${displayName}`,
      `affordable ${catName.toLowerCase()} ${displayName}`,
      `ratings and reviews for ${catName.toLowerCase()} in ${displayName}`,
    ],
    alternates: {
      canonical: `${APP_BASE_URL}/${locationSlug}/${categorySlug}`,
    },
    openGraph: {
      title: `Best ${catName} in ${displayName} | RankCity`,
      description,
      url: `${APP_BASE_URL}/${locationSlug}/${categorySlug}`,
      siteName: 'RankCity',
      locale: 'en_IN',
      type: 'website',
      images: [
        {
          url: `${APP_BASE_URL}/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: `Top ${catName} in ${displayName}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Best ${catName} in ${displayName} | RankCity`,
      description,
      images: [`${APP_BASE_URL}/og-image.jpg`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function LocationCategoryPage({ params }: LocationCategoryPageProps) {
  const { location: locationSlug, category: categorySlug } = await params;
  const loc = resolveLocationRecord(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);

  if (!loc || !category) {
    notFound();
  }

  const { displayName, cityName, stateName } = getLocationDisplayName(loc);
  const catName = category.name;

  // Get matching businesses for server-side ItemList schema
  const isLocality = Boolean(loc.locality && loc.locality !== 'All Localities');
  const matchingBusinesses = db.businesses.filter(
    (b) =>
      (b.categoryId === category.id || b.categoryId === categorySlug) &&
      (b.locationId === loc.id ||
        (isLocality && b.locality?.toLowerCase() === loc.locality?.toLowerCase()) ||
        (!isLocality &&
          (b.city.toLowerCase() === cityName.toLowerCase() ||
            (locationSlug === 'delhi' && b.city.toLowerCase() === 'new delhi'))))
  );

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: displayName, url: `/${locationSlug}` },
    { name: catName, url: `/${locationSlug}/${categorySlug}` },
  ]);

  const itemListSchema = generateCategoryItemListSchema(
    displayName,
    catName,
    matchingBusinesses
  );

  const faqSchema = generateFAQSchema(getCategoryAeoFaqs(displayName, catName));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <RankingBoardClient category={categorySlug} location={locationSlug} />
    </>
  );
}
