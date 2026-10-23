import { MetadataRoute } from 'next';
import { initialCategories, initialLocations } from '@/lib/db/initialData';
import { db } from '@/lib/db';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://rankcity.in';
  const currentDate = new Date().toISOString();

  // 1. High-priority Static Core Pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/emergency`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/how-it-works`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/for-business`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/add-business`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/refund-policy`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  // 2. City Directory Landing Pages (GEO Local Search)
  const cityRoutes: MetadataRoute.Sitemap = initialLocations.map((loc) => ({
    url: `${baseUrl}/${loc.slug}`,
    lastModified: currentDate,
    changeFrequency: loc.locality === 'All Localities' ? 'daily' : 'weekly',
    priority: loc.locality === 'All Localities' ? 0.9 : 0.8,
  }));

  // 3. City + Category Discovery Pages (e.g. /indore/hotels, /mumbai/restaurants)
  const primaryCities = initialLocations.filter((l) => l.locality === 'All Localities');
  const cityCategoryRoutes: MetadataRoute.Sitemap = [];
  const rankingRoutes: MetadataRoute.Sitemap = [];

  for (const loc of primaryCities) {
    for (const cat of initialCategories) {
      cityCategoryRoutes.push({
        url: `${baseUrl}/${loc.slug}/${cat.slug}`,
        lastModified: currentDate,
        changeFrequency: 'daily',
        priority: 0.95,
      });

      rankingRoutes.push({
        url: `${baseUrl}/rankings/${cat.slug}/${loc.slug}`,
        lastModified: currentDate,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    }
  }

  // 4. Canonical Business Profile Detail Pages (LocalBusiness GEO entities)
  const businessRoutes: MetadataRoute.Sitemap = db.businesses.map((biz) => ({
    url: `${baseUrl}/business/${biz.slug}`,
    lastModified: biz.createdAt || currentDate,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...cityRoutes,
    ...cityCategoryRoutes,
    ...rankingRoutes,
    ...businessRoutes,
  ];
}
