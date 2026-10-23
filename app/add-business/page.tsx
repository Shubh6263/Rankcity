import type { Metadata } from 'next';
import { AddBusinessClient } from '@/components/business/AddBusinessClient';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: 'List Your Business for Free | Add Local Business | RankCity',
  description:
    'Register and list your business for free on RankCity. Get discovered by local customers with direct phone calls, WhatsApp inquiries, verified badges, and monthly ranking auctions.',
  keywords: [
    'add business',
    'list business free',
    'local business registration india',
    'register shop on rankcity',
    'indore business directory registration',
    'get more local customers',
    'verified business badge',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/add-business`,
  },
  openGraph: {
    title: 'List Your Business on RankCity - 100% Free Forever',
    description:
      'Connect directly with nearby customers in your city. Upload business documents to earn a verified trust badge.',
    url: `${APP_BASE_URL}/add-business`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'Add Your Business to RankCity',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'List Your Business for Free | RankCity',
    description: 'Get verified and reach thousands of local customers in your city.',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AddBusinessPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Add Your Business', url: '/add-business' },
  ]);

  const faqSchema = generateFAQSchema([
    {
      question: 'Is listing a business on RankCity really free?',
      answer:
        'Yes, listing your business profile on RankCity with phone numbers, WhatsApp, photos, address, and timings is 100% free with zero hidden commissions.',
    },
    {
      question: 'How do I earn a verified trust badge on RankCity?',
      answer:
        'During or after registration, submit basic proof of registration such as a GST certificate, Gumasta license, or business PAN. Our verification team reviews submissions within 24-48 hours.',
    },
    {
      question: 'Can I participate in sponsored ranking auctions?',
      answer:
        'Yes! Once your business is listed, you can access the Publisher dashboard and bid for #1, #2, or top-10 sponsored visibility in your specific city and category.',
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
      <AddBusinessClient />
    </>
  );
}
