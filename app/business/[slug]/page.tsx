import type { Metadata } from 'next';
import { db } from '@/lib/db';
import {
  generateLocalBusinessSchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
  getBusinessAeoFaqs,
  APP_BASE_URL,
} from '@/lib/seo/schema';
import { BusinessProfileClient } from '@/components/business/BusinessProfileClient';

interface BusinessPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BusinessPageProps): Promise<Metadata> {
  const { slug } = await params;
  const business = db.getBusinessBySlug(slug) || db.getBusinessById(slug);

  if (!business) {
    return {
      title: 'Business Not Found | RankCity',
      description: 'The requested business listing was not found on RankCity.',
      robots: { index: false, follow: false },
    };
  }

  const category = db.getCategoryById(business.categoryId);
  const catName = category?.name || 'Local Business';
  const city = business.city || 'Indore';
  const localityStr = business.locality && business.locality !== 'All Localities' ? `${business.locality}, ` : '';
  const ratingStr =
    business.rating > 0 && business.reviewCount > 0
      ? ` Verified rating: ${business.rating.toFixed(1)}★ (${business.reviewCount}+ reviews).`
      : '';

  const title = `${business.name} - ${city} | Verified Reviews, Contact & Location | RankCity`;
  const description = `${business.name} in ${localityStr}${city}. Phone: ${business.phone || 'Direct listing'}.${ratingStr} View address, services, photos, and direct WhatsApp contact.`;

  const coverImg = business.coverImage || `${APP_BASE_URL}/og-image.jpg`;

  return {
    title,
    description,
    keywords: [
      business.name,
      `${business.name} ${city}`,
      `${business.name} contact number`,
      `${business.name} address`,
      `${business.name} reviews`,
      `${catName.toLowerCase()} in ${city}`,
      `best ${catName.toLowerCase()} in ${city}`,
      `verified local business ${city}`,
    ],
    alternates: {
      canonical: `${APP_BASE_URL}/business/${business.slug || slug}`,
    },
    openGraph: {
      title: `${business.name} - ${city} | RankCity`,
      description: business.description || description,
      url: `${APP_BASE_URL}/business/${business.slug || slug}`,
      siteName: 'RankCity',
      locale: 'en_IN',
      type: 'website',
      images: [
        {
          url: coverImg,
          width: 1200,
          height: 630,
          alt: `${business.name} in ${city}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${business.name} - ${city} | RankCity`,
      description: business.description || description,
      images: [coverImg],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function BusinessPage({ params }: BusinessPageProps) {
  const { slug } = await params;
  const business = db.getBusinessBySlug(slug) || db.getBusinessById(slug);

  let localBusinessSchema: any = null;
  let breadcrumbSchema: any = null;
  let faqSchema: any = null;

  if (business) {
    const city = business.city || 'Indore';
    const reviews = db.reviews.filter((r) => r.businessId === business.id && r.status === 'approved');
    localBusinessSchema = generateLocalBusinessSchema(business, reviews);
    breadcrumbSchema = generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: city, url: `/${city.toLowerCase().replace(/\s+/g, '-')}` },
      { name: business.name, url: `/business/${business.slug || slug}` },
    ]);
    faqSchema = generateFAQSchema(getBusinessAeoFaqs(business));
  }

  return (
    <>
      {localBusinessSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
      )}
      {breadcrumbSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
      )}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <BusinessProfileClient slug={slug} initialBusiness={business || null} />
    </>
  );
}
