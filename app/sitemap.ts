import { MetadataRoute } from 'next';
import { initialCategories, initialLocations } from '@/lib/db/initialData';
import { db } from '@/lib/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://rankcity.in';
  const currentDate = new Date().toISOString();

  const uniqueUrls = new Set<string>();
  const sitemapEntries: MetadataRoute.Sitemap = [];

  function addEntry(entry: MetadataRoute.Sitemap[number]) {
    if (!uniqueUrls.has(entry.url)) {
      uniqueUrls.add(entry.url);
      sitemapEntries.push(entry);
    }
  }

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
  staticRoutes.forEach(addEntry);

  // 2. City & Locality Directory Landing Pages (GEO Local Search)
  for (const loc of initialLocations) {
    addEntry({
      url: `${baseUrl}/${loc.slug}`,
      lastModified: currentDate,
      changeFrequency: loc.locality === 'All Localities' ? 'daily' : 'weekly',
      priority: loc.locality === 'All Localities' ? 0.9 : 0.8,
    });
  }

  // 3. City + Category Discovery Pages & Ranking Boards
  const primaryCities = initialLocations.filter((l) => l.locality === 'All Localities');

  for (const loc of primaryCities) {
    for (const cat of initialCategories) {
      addEntry({
        url: `${baseUrl}/${loc.slug}/${cat.slug}`,
        lastModified: currentDate,
        changeFrequency: 'daily',
        priority: 0.95,
      });

      addEntry({
        url: `${baseUrl}/rankings/${cat.slug}/${loc.slug}`,
        lastModified: currentDate,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    }
  }

  // 4. Canonical Business Profile Detail Pages (LocalBusiness GEO entities)
  for (const biz of db.businesses) {
    if (biz.slug) {
      addEntry({
        url: `${baseUrl}/business/${biz.slug}`,
        lastModified: biz.createdAt || currentDate,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    }
  }

  return sitemapEntries;
}
