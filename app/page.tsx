import type { Metadata } from 'next';
import { HomePageClient } from '@/components/home/HomePageClient';
import {
  generateGenericItemListSchema,
  generateFAQSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';
import { initialLocations } from '@/lib/db/initialData';
import { HOME_FAQS } from '@/lib/seo/homeFaqs';

export const metadata: Metadata = {
  title: 'RankCity - Discover the Best Businesses in Your City | Local Search & Verified Rankings',
  description:
    'Discover top-rated, trusted, and verified local businesses, luxury hotels, authentic restaurants, hospitals, and services across Indore, Bhopal, Mumbai, and top Indian cities with real reviews.',
  keywords: [
    'local business search india',
    'best hotels in indore',
    'top restaurants in indore',
    'best hospitals in bhopal',
    'verified local businesses',
    'rankcity',
    'local search engine india',
    'top rated businesses near me',
    'indore business directory',
    'bhopal hotels and clinics',
    'mumbai business directory',
    'bengaluru local services',
    'delhi verified services',
    'sponsored ranking marketplace',
    'local services reviews and ratings',
  ],
  alternates: {
    canonical: APP_BASE_URL,
  },
  openGraph: {
    title: 'RankCity - Discover the Best Businesses in Your City',
    description:
      'Explore top-rated, trusted, and verified local businesses, luxury hotels, authentic restaurants, hospitals, and services across Indian cities.',
    url: APP_BASE_URL,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'RankCity - Local Business Discovery and Sponsored Rankings',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RankCity - Discover the Best Businesses in Your City',
    description:
      'Top-rated, trusted and verified local businesses, hotels, restaurants, and hospitals across Indian cities — all in one place.',
    creator: '@rankcityin',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function HomePage() {
  const topCities = initialLocations
    .filter((l) => l.locality === 'All Localities')
    .slice(0, 10);

  const cityHubItemListSchema = generateGenericItemListSchema(
    'Top Cities on RankCity',
    'Explore verified businesses across major Indian hubs and commercial centers.',
    topCities.map((c) => ({
      name: `${c.city} Local Business Directory`,
      url: `/${c.slug}`,
      description: `Find top hotels, dining, healthcare, and services in ${c.city}, ${c.state}.`,
    }))
  );

  const homeFaqSchema = generateFAQSchema(
    HOME_FAQS.map((f) => ({
      question: f.q,
      answer: f.a,
    }))
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(cityHubItemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema) }}
      />
      <HomePageClient />
    </>
  );
}
