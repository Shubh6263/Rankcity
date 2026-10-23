import type { Metadata } from 'next';
import { ContactClient } from '@/components/contact/ContactClient';
import { generateBreadcrumbSchema, APP_BASE_URL } from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: 'Contact Support & Corporate Headquarters | RankCity',
  description:
    'Get in touch with RankCity for local business verification, transparent ranking auction guidance, GST billing inquiries, and strategic partnerships.',
  keywords: [
    'contact rankcity',
    'rankcity customer support',
    'business verification help',
    'indore office address',
    'rankcity phone number',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/contact`,
  },
  openGraph: {
    title: 'Contact RankCity Support & Headquarters',
    description:
      'Have questions regarding business verification, ranking auctions, or advertising? Contact our dedicated support team.',
    url: `${APP_BASE_URL}/contact`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ContactPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Contact & Support', url: '/contact' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ContactClient />
    </>
  );
}
