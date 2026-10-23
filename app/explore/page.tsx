import type { Metadata } from 'next';
import { ExploreClient } from '@/components/explore/ExploreClient';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: 'Explore Verified Businesses & Local Services | RankCity',
  description:
    'Search, filter, and discover top-rated local businesses, luxury hotels, authentic restaurants, hospitals, and clinics across Indore, Bhopal, Mumbai, and top Indian cities with direct contact.',
  keywords: [
    'explore local businesses',
    'find businesses near me',
    'indore hotels and restaurants',
    'bhopal local directory',
    'verified business search india',
    'rankcity explore',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/explore`,
  },
  openGraph: {
    title: 'Explore Top Businesses in Your City | RankCity',
    description:
      'Search and filter verified local businesses across India. Direct phone, WhatsApp, and Google Maps navigation.',
    url: `${APP_BASE_URL}/explore`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'Explore RankCity Local Businesses',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Explore Businesses | RankCity',
    description: 'Find verified businesses and ratings across your city.',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ExplorePage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Explore Directory', url: '/explore' },
  ]);

  const faqSchema = generateFAQSchema([
    {
      question: 'How do I explore top-rated businesses on RankCity?',
      answer:
        'Use the search bar, filter by category or city, and toggle between grid or map views to discover verified local businesses.',
    },
    {
      question: 'What does the verified badge on a business profile mean?',
      answer:
        'A verified badge indicates that the business has submitted official documentation (such as GSTIN or Gumasta) verified by RankCity administrators.',
    },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <ExploreClient />
    </>
  );
}
