import type { Metadata } from 'next';
import { db } from '@/lib/db';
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

function formatCityName(slug: string): string {
  if (slug === 'new-delhi' || slug === 'delhi') return 'New Delhi';
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function generateMetadata({ params }: LocationCategoryPageProps): Promise<Metadata> {
  const { location: locationSlug, category: categorySlug } = await params;
  const cityName = formatCityName(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);
  const catName = category?.name || categorySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  const title = `Top 10 Best ${catName} in ${cityName} (2025) - Verified Reviews & Price | RankCity`;
  const description = `Discover top-rated, verified ${catName.toLowerCase()} in ${cityName}. Compare authentic ratings, customer reviews, contact numbers, price ranges, and direct WhatsApp booking on RankCity.`;

  return {
    title,
    description,
    keywords: [
      `best ${catName.toLowerCase()} in ${cityName}`,
      `top ${catName.toLowerCase()} ${cityName}`,
      `${cityName} ${catName.toLowerCase()} directory`,
      `${catName.toLowerCase()} near me ${cityName}`,
      `verified ${catName.toLowerCase()} in ${cityName}`,
      `affordable ${catName.toLowerCase()} ${cityName}`,
      `ratings and reviews for ${catName.toLowerCase()} in ${cityName}`,
    ],
    alternates: {
      canonical: `${APP_BASE_URL}/${locationSlug}/${categorySlug}`,
    },
    openGraph: {
      title: `Best ${catName} in ${cityName} | RankCity`,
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
          alt: `Top ${catName} in ${cityName}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Best ${catName} in ${cityName} | RankCity`,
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
  const cityName = formatCityName(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);
  const catName = category?.name || categorySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  // Get matching businesses for server-side ItemList schema
  const matchingBusinesses = db.businesses.filter(
    (b) =>
      (b.city.toLowerCase() === cityName.toLowerCase() ||
        (locationSlug === 'delhi' && b.city.toLowerCase() === 'new delhi')) &&
      (b.categoryId === category?.id || b.categoryId === categorySlug)
  );

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: cityName, url: `/${locationSlug}` },
    { name: catName, url: `/${locationSlug}/${categorySlug}` },
  ]);

  const itemListSchema = generateCategoryItemListSchema(
    cityName,
    catName,
    matchingBusinesses.length > 0 ? matchingBusinesses : db.businesses.slice(0, 5)
  );

  const faqSchema = generateFAQSchema(getCategoryAeoFaqs(cityName, catName));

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
