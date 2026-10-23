/**
 * RankCity SEO, AEO & GEO Verification Test Suite
 * Validates metadata, robots.txt, sitemap.xml, Schema.org JSON-LD, and route structure.
 */

const fs = require('fs');
const path = require('path');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failCount++;
  }
}

console.log('=== RankCity SEO, AEO & GEO Verification Suite ===\n');

// 1. Verify robots.txt build artifact
const robotsBodyPath = path.join(__dirname, '../.next/server/app/robots.txt.body');
if (fs.existsSync(robotsBodyPath)) {
  const robotsTxt = fs.readFileSync(robotsBodyPath, 'utf8');
  assert(robotsTxt.includes('User-Agent: *'), 'robots.txt has wildcard User-Agent');
  assert(robotsTxt.includes('User-Agent: Googlebot'), 'robots.txt explicitly targets Googlebot');
  assert(robotsTxt.includes('User-Agent: Bingbot'), 'robots.txt explicitly targets Bingbot');
  assert(robotsTxt.includes('User-Agent: GPTBot'), 'robots.txt explicitly targets GPTBot (OpenAI)');
  assert(robotsTxt.includes('User-Agent: PerplexityBot'), 'robots.txt explicitly targets PerplexityBot');
  assert(robotsTxt.includes('User-Agent: ClaudeBot'), 'robots.txt explicitly targets ClaudeBot');
  assert(robotsTxt.includes('User-Agent: Google-Extended'), 'robots.txt explicitly targets Google-Extended');
  assert(robotsTxt.includes('Disallow: /admin'), 'robots.txt protects /admin');
  assert(robotsTxt.includes('Disallow: /publisher'), 'robots.txt protects /publisher');
  assert(robotsTxt.includes('Disallow: /api/*'), 'robots.txt protects /api/*');
  assert(robotsTxt.includes('Disallow: /account'), 'robots.txt protects /account');
  assert(robotsTxt.includes('Allow: /emergency'), 'robots.txt explicitly allows /emergency');
  assert(robotsTxt.includes('Sitemap: https://rankcity.in/sitemap.xml'), 'robots.txt links to canonical sitemap');
  assert(robotsTxt.includes('Host: https://rankcity.in'), 'robots.txt specifies canonical Host');
} else {
  assert(false, 'robots.txt.body build artifact exists');
}

// 2. Verify sitemap.xml build artifact
const sitemapBodyPath = path.join(__dirname, '../.next/server/app/sitemap.xml.body');
if (fs.existsSync(sitemapBodyPath)) {
  const sitemapXml = fs.readFileSync(sitemapBodyPath, 'utf8');
  assert(sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'sitemap.xml has standard XML declaration');
  assert(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'sitemap.xml defines standard urlset schema');
  assert(sitemapXml.includes('<loc>https://rankcity.in</loc>'), 'sitemap.xml contains homepage');
  assert(sitemapXml.includes('<loc>https://rankcity.in/explore</loc>'), 'sitemap.xml contains /explore');
  assert(sitemapXml.includes('<loc>https://rankcity.in/categories</loc>'), 'sitemap.xml contains /categories');
  assert(sitemapXml.includes('<loc>https://rankcity.in/emergency</loc>'), 'sitemap.xml contains /emergency');
  assert(sitemapXml.includes('<loc>https://rankcity.in/pricing</loc>'), 'sitemap.xml contains /pricing');
  assert(sitemapXml.includes('<loc>https://rankcity.in/how-it-works</loc>'), 'sitemap.xml contains /how-it-works');
  assert(sitemapXml.includes('<loc>https://rankcity.in/for-business</loc>'), 'sitemap.xml contains /for-business');
  assert(sitemapXml.includes('<loc>https://rankcity.in/add-business</loc>'), 'sitemap.xml contains /add-business');
  assert(sitemapXml.includes('<loc>https://rankcity.in/contact</loc>'), 'sitemap.xml contains /contact');
  assert(sitemapXml.includes('<loc>https://rankcity.in/terms</loc>'), 'sitemap.xml contains /terms');
  assert(sitemapXml.includes('<loc>https://rankcity.in/privacy</loc>'), 'sitemap.xml contains /privacy');
  assert(sitemapXml.includes('<loc>https://rankcity.in/refund-policy</loc>'), 'sitemap.xml contains /refund-policy');
  assert(sitemapXml.includes('<loc>https://rankcity.in/indore</loc>'), 'sitemap.xml contains city landing /indore');
  assert(sitemapXml.includes('<loc>https://rankcity.in/mumbai</loc>'), 'sitemap.xml contains city landing /mumbai');
  assert(sitemapXml.includes('<loc>https://rankcity.in/bhopal</loc>'), 'sitemap.xml contains city landing /bhopal');
  assert(sitemapXml.includes('<loc>https://rankcity.in/indore/hotels</loc>'), 'sitemap.xml contains city+category /indore/hotels');
  assert(sitemapXml.includes('<loc>https://rankcity.in/indore/restaurants</loc>'), 'sitemap.xml contains city+category /indore/restaurants');
  assert(sitemapXml.includes('<loc>https://rankcity.in/rankings/hotels/indore</loc>'), 'sitemap.xml contains rankings /rankings/hotels/indore');
  assert(sitemapXml.includes('<changefreq>daily</changefreq>'), 'sitemap.xml defines daily change frequencies for active directories');
  assert(sitemapXml.includes('<priority>1</priority>') || sitemapXml.includes('<priority>1.0</priority>'), 'sitemap.xml defines top priority 1.0');
} else {
  assert(false, 'sitemap.xml.body build artifact exists');
}

// 3. Verify Server Components & Metadata Exports across routes
const routesToCheck = [
  { path: 'app/page.tsx', hasMeta: true, name: 'Home page' },
  { path: 'app/[location]/page.tsx', hasGenMeta: true, name: 'City landing page' },
  { path: 'app/[location]/[category]/page.tsx', hasGenMeta: true, name: 'City + Category discovery page' },
  { path: 'app/business/[slug]/page.tsx', hasGenMeta: true, name: 'Business profile canonical page' },
  { path: 'app/categories/page.tsx', hasMeta: true, name: 'Categories hub' },
  { path: 'app/explore/page.tsx', hasMeta: true, name: 'Explore directory' },
  { path: 'app/pricing/page.tsx', hasMeta: true, name: 'Pricing & auction simulator' },
  { path: 'app/emergency/page.tsx', hasMeta: true, name: '24x7 Emergency directory' },
  { path: 'app/contact/page.tsx', hasMeta: true, name: 'Contact & support page' },
  { path: 'app/add-business/page.tsx', hasMeta: true, name: 'Add business listing' },
  { path: 'app/search/page.tsx', hasMeta: true, name: 'Search page' },
  { path: 'app/how-it-works/page.tsx', hasMeta: true, name: 'How it works page' },
  { path: 'app/for-business/page.tsx', hasMeta: true, name: 'For business page' },
  { path: 'app/terms/page.tsx', hasMeta: true, name: 'Terms of service' },
  { path: 'app/privacy/page.tsx', hasMeta: true, name: 'Privacy policy' },
  { path: 'app/refund-policy/page.tsx', hasMeta: true, name: 'Refund policy' },
];

for (const route of routesToCheck) {
  const fullPath = path.join(__dirname, '..', route.path);
  assert(fs.existsSync(fullPath), `${route.name} file exists (${route.path})`);
  const content = fs.readFileSync(fullPath, 'utf8');
  assert(!content.startsWith("'use client'") && !content.startsWith('"use client"'), `${route.name} is a Server Component (not 'use client')`);
  if (route.hasMeta) {
    assert(content.includes('export const metadata'), `${route.name} exports metadata object`);
  }
  if (route.hasGenMeta) {
    assert(content.includes('export async function generateMetadata'), `${route.name} exports generateMetadata function`);
  }
}

// 4. Verify Root Layout SEO & AEO Schemas
const layoutPath = path.join(__dirname, '../app/layout.tsx');
const layoutContent = fs.readFileSync(layoutPath, 'utf8');
assert(layoutContent.includes('generateOrganizationSchema()'), 'Root layout generates Organization schema');
assert(layoutContent.includes('generateWebSiteSchema()'), 'Root layout generates WebSite schema');
assert(layoutContent.includes('application/ld+json'), 'Root layout renders application/ld+json script tags');
assert(layoutContent.includes('canonical:'), 'Root layout defines canonical tag');
assert(layoutContent.includes('openGraph:'), 'Root layout defines OpenGraph configuration');
assert(layoutContent.includes('twitter:'), 'Root layout defines Twitter card configuration');

console.log('\n========================================');
console.log(`Results: ${passCount} PASSED, ${failCount} FAILED`);
console.log('========================================');

if (failCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL SEO, AEO & GEO VERIFICATION CHECKS PASSED PERFECTLY!\n');
}

