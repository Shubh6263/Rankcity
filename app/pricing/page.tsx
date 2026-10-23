import type { Metadata } from 'next';
import { PricingClient } from '@/components/pricing/PricingClient';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: 'Transparent Pricing & Rank Auction Simulator | RankCity',
  description:
    'Simulate monthly bids, understand second-price auction mechanics, calculate ROI, and review cost-per-click rates for #1 sponsored visibility on RankCity.',
  keywords: [
    'local business advertising pricing',
    'rankcity bidding auction',
    'sponsor ranking cost',
    'local search cpc india',
    'indore business promotion rates',
    'transparent local ads',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/pricing`,
  },
  openGraph: {
    title: 'RankCity Pricing & Auction Simulator',
    description:
      'Transparent second-price auction bidding for local business sponsored rankings. Pay only what is needed to hold your rank.',
    url: `${APP_BASE_URL}/pricing`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'RankCity Pricing Simulator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RankCity Pricing & Auction Simulator',
    description: 'Calculate ROI and bid positions for top rankings in your city.',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PricingPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Pricing & Auction Simulator', url: '/pricing' },
  ]);

  const faqSchema = generateFAQSchema([
    {
      question: 'How does the RankCity second-price auction work?',
      answer:
        'Advertisers set a maximum monthly bid. The server-authoritative engine determines the required price based on competing bids. You only pay the minimum required amount to maintain your rank, never paying your full maximum bid unnecessarily.',
    },
    {
      question: 'Is creating a business profile completely free?',
      answer:
        'Yes. Standard business listings with direct phone, WhatsApp, and navigation links are 100% free forever on RankCity. Sponsored positions are completely optional.',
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
      <PricingClient />
    </>
  );
}
