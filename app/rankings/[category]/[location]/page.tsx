import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { APP_BASE_URL, generateBreadcrumbSchema } from '@/lib/seo/schema';
import { RankingBoardClient } from '@/components/rankings/RankingBoardClient';

interface RankingPageProps {
  params: Promise<{
    category: string;
    location: string;
  }>;
}

function formatCityName(slug: string): string {
  if (slug === 'new-delhi' || slug === 'delhi') return 'New Delhi';
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function generateMetadata({ params }: RankingPageProps): Promise<Metadata> {
  const { category: categorySlug, location: locationSlug } = await params;
  const cityName = formatCityName(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);
  const catName = category?.name || categorySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return {
    title: `Live Ranking Board: ${catName} in ${cityName} | RankCity`,
    description: `Real-time local rankings and transparent sponsored auction board for ${catName.toLowerCase()} in ${cityName}.`,
    alternates: {
      canonical: `${APP_BASE_URL}/${locationSlug}/${categorySlug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RankingBoardPage({ params }: RankingPageProps) {
  const { category: categorySlug, location: locationSlug } = await params;
  const cityName = formatCityName(locationSlug);
  const category = db.getCategoryBySlug(categorySlug) || db.getCategoryById(categorySlug);
  const catName = category?.name || categorySlug;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: cityName, url: `/${locationSlug}` },
    { name: `${catName} Rankings`, url: `/rankings/${categorySlug}/${locationSlug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <RankingBoardClient category={categorySlug} location={locationSlug} />
    </>
  );
}
