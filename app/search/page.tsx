import type { Metadata } from 'next';
import { SearchClient } from '@/components/search/SearchClient';
import { APP_BASE_URL } from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: 'Search Local Businesses & Services | RankCity',
  description:
    'Search and find top-rated local businesses, restaurants, hotels, and healthcare services across India on RankCity.',
  alternates: {
    canonical: `${APP_BASE_URL}/explore`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function SearchPage() {
  return <SearchClient />;
}
