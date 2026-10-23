import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

export default async function CategoryRankingPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (category === 'services' || category === 'technology' || category === 'it-software-marketing') {
    redirect(`/rankings/${category}/bengaluru`);
  } else if (category === 'business' || category === 'real-estate') {
    redirect(`/rankings/${category}/mumbai`);
  } else {
    redirect(`/rankings/${category}/indore`);
  }
}
