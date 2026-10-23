import type { Metadata } from 'next';
import { CategoriesClient } from '@/components/categories/CategoriesClient';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateGenericItemListSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';
import { initialCategories } from '@/lib/db/initialData';

export const metadata: Metadata = {
  title: 'All Business Categories & Local Services Directory | RankCity',
  description:
    'Browse all 18+ business categories and specialized local services across Indian cities. Find verified hotels, restaurants, hospitals, salons, schools, automotive repair, and real estate on RankCity.',
  keywords: [
    'business categories',
    'local business directory',
    'services directory india',
    'top hotels and restaurants',
    'healthcare and doctors directory',
    'salon and spa directory',
    'local services search',
    'rankcity categories',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/categories`,
  },
  openGraph: {
    title: 'All Business Categories & Local Services Directory | RankCity',
    description:
      'Explore verified categories across Indian cities. Direct phone, WhatsApp, and Google Maps directions.',
    url: `${APP_BASE_URL}/categories`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'RankCity Business Categories',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'All Business Categories | RankCity',
    description: 'Explore verified business categories and top-rated services.',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function CategoriesPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Categories Directory', url: '/categories' },
  ]);

  const categoryItemListSchema = generateGenericItemListSchema(
    'Business Categories on RankCity',
    'Browse verified business categories across India.',
    initialCategories.map((c) => ({
      name: c.name,
      url: `/indore/${c.slug}`,
      description: c.description,
    }))
  );

  const faqSchema = generateFAQSchema([
    {
      question: 'What business categories are available on RankCity?',
      answer:
        'RankCity organizes local businesses into verified hierarchies including Hotels & Hospitality, Food & Dining, Healthcare & Medical, Salons & Spa, Gyms & Fitness, Automobile, Real Estate, Education, and Home Services.',
    },
    {
      question: 'How do I find businesses in my city under a specific category?',
      answer:
        'Select any category card or choose your city from the location switcher to view verified businesses, ratings, phone numbers, and transparent rankings.',
    },
    {
      question: 'Can business owners list under multiple subcategories?',
      answer:
        'Yes. When registering or editing a business profile, owners can select their primary category and relevant subcategory specializations.',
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(categoryItemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <CategoriesClient />
    </>
  );
}
