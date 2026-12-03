import type { Metadata } from 'next';
import { EmergencyClient } from '@/components/emergency/EmergencyClient';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  APP_BASE_URL,
} from '@/lib/seo/schema';

export const metadata: Metadata = {
  title: '24x7 Emergency Services, Hospitals & Helplines Directory | RankCity',
  description:
    'Instant access to verified 24x7 emergency contacts, police, ambulance, fire control, disaster management, blood banks, and trauma centers across Bhopal, Mumbai, Delhi, Bengaluru, and India.',
  keywords: [
    'emergency numbers bhopal',
    'ambulance number bhopal',
    'police helpline madhya pradesh',
    '24x7 hospital helpline',
    'emergency services india',
    'fire brigade helpline',
    'blood bank contact',
    'women helpline 1090',
    'rankcity emergency directory',
  ],
  alternates: {
    canonical: `${APP_BASE_URL}/emergency`,
  },
  openGraph: {
    title: '24x7 Emergency Numbers & Helplines Directory | RankCity',
    description:
      'Direct one-tap dialing for police (112), ambulance (108), fire (101), blood banks, and verified trauma centers across Indian cities.',
    url: `${APP_BASE_URL}/emergency`,
    siteName: 'RankCity',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${APP_BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'RankCity Emergency Helplines',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '24x7 Emergency Services & Helplines | RankCity',
    description: 'Instant one-tap dialing for verified emergency helplines across Indian cities.',
    images: [`${APP_BASE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function EmergencyPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Emergency Directory', url: '/emergency' },
  ]);

  const faqSchema = generateFAQSchema([
    {
      question: 'What is the national emergency number in India?',
      answer:
        'Dial 112 for all-in-one emergency response (Police, Fire, Ambulance) across India.',
    },
    {
      question: 'How do I call an ambulance in Bhopal or across India?',
      answer:
        'Dial 108 for government emergency ambulance or 102 for maternity and child healthcare transport.',
    },
    {
      question: 'Are the emergency contacts verified on RankCity?',
      answer:
        'Yes. All official helplines, blood banks, disaster control rooms, and hospital trauma centers listed on RankCity are verified for immediate direct one-tap calling.',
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
      <EmergencyClient />
    </>
  );
}
