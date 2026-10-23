/**
 * RankCity SEO, AEO & GEO Verification Test Suite
 * Validates metadata, robots.txt, sitemap.xml, Schema.org JSON-LD, Server Component exports,
 * and confirms 0 duplicate client-side schemas.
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

// 1. Verify app/robots.ts source and directives
const robotsSourcePath = path.join(__dirname, '../app/robots.ts');
assert(fs.existsSync(robotsSourcePath), 'app/robots.ts source exists');

const robotsSrc = fs.readFileSync(robotsSourcePath, 'utf8');
assert(robotsSrc.includes("userAgent: '*'"), 'robots.ts targets wildcard user-agent');
assert(robotsSrc.includes("'Googlebot'"), 'robots.ts targets Googlebot');
assert(robotsSrc.includes("'Bingbot'"), 'robots.ts targets Bingbot');
assert(robotsSrc.includes("'GPTBot'"), 'robots.ts targets GPTBot (OpenAI)');
assert(robotsSrc.includes("'PerplexityBot'"), 'robots.ts targets PerplexityBot');
assert(robotsSrc.includes("'ClaudeBot'"), 'robots.ts targets ClaudeBot (Anthropic)');
assert(robotsSrc.includes("'Google-Extended'"), 'robots.ts targets Google-Extended (Gemini / AI Overviews)');
assert(robotsSrc.includes("'/admin'"), 'robots.ts disallows /admin');
assert(robotsSrc.includes("'/publisher'"), 'robots.ts disallows /publisher');
assert(robotsSrc.includes("'/account'"), 'robots.ts disallows /account');
assert(robotsSrc.includes("'/saved'"), 'robots.ts disallows /saved');
assert(robotsSrc.includes("'/claim'"), 'robots.ts disallows /claim');
assert(robotsSrc.includes("'/api'"), 'robots.ts disallows /api');
assert(robotsSrc.includes("'/login'"), 'robots.ts disallows /login');
assert(robotsSrc.includes("'/sign-in'"), 'robots.ts disallows /sign-in');
assert(robotsSrc.includes("'/sign-up'"), 'robots.ts disallows /sign-up');
assert(robotsSrc.includes('sitemap:'), 'robots.ts links to sitemap.xml');
assert(robotsSrc.includes('host:'), 'robots.ts specifies canonical host');

// Optional: If production build artifact exists, verify rendered robots.txt
const robotsBodyPath = path.join(__dirname, '../.next/server/app/robots.txt.body');
if (fs.existsSync(robotsBodyPath)) {
  const robotsTxt = fs.readFileSync(robotsBodyPath, 'utf8');
  assert(robotsTxt.includes('User-Agent: *'), 'Build artifact robots.txt has User-Agent: *');
  assert(robotsTxt.includes('Sitemap: https://rankcity.in/sitemap.xml'), 'Build artifact robots.txt has sitemap link');
}

// 2. Verify app/sitemap.ts source and dynamic generation
const sitemapSourcePath = path.join(__dirname, '../app/sitemap.ts');
assert(fs.existsSync(sitemapSourcePath), 'app/sitemap.ts source exists');

const sitemapSrc = fs.readFileSync(sitemapSourcePath, 'utf8');
assert(sitemapSrc.includes('export default async function sitemap'), 'app/sitemap.ts exports async sitemap function');
assert(sitemapSrc.includes('uniqueUrls'), 'sitemap.ts uses Set deduplication to prevent duplicate URLs');
assert(sitemapSrc.includes('${baseUrl}/explore'), 'sitemap.ts includes /explore');
assert(sitemapSrc.includes('${baseUrl}/categories'), 'sitemap.ts includes /categories');
assert(sitemapSrc.includes('${baseUrl}/emergency'), 'sitemap.ts includes /emergency');
assert(sitemapSrc.includes('${baseUrl}/pricing'), 'sitemap.ts includes /pricing');
assert(sitemapSrc.includes('${baseUrl}/how-it-works'), 'sitemap.ts includes /how-it-works');
assert(sitemapSrc.includes('${baseUrl}/for-business'), 'sitemap.ts includes /for-business');
assert(sitemapSrc.includes('${baseUrl}/add-business'), 'sitemap.ts includes /add-business');
assert(sitemapSrc.includes('${baseUrl}/contact'), 'sitemap.ts includes /contact');
assert(sitemapSrc.includes('${baseUrl}/terms'), 'sitemap.ts includes /terms');
assert(sitemapSrc.includes('${baseUrl}/privacy'), 'sitemap.ts includes /privacy');
assert(sitemapSrc.includes('${baseUrl}/refund-policy'), 'sitemap.ts includes /refund-policy');
assert(sitemapSrc.includes('${baseUrl}/${loc.slug}'), 'sitemap.ts includes city landing routes');
assert(sitemapSrc.includes('${baseUrl}/${loc.slug}/${cat.slug}'), 'sitemap.ts includes city+category discovery routes');
assert(sitemapSrc.includes('${baseUrl}/rankings/${cat.slug}/${loc.slug}'), 'sitemap.ts includes ranking routes');
assert(sitemapSrc.includes('${baseUrl}/business/${biz.slug}'), 'sitemap.ts includes business canonical profile routes');
assert(sitemapSrc.includes("changeFrequency: 'daily'"), 'sitemap.ts defines daily change frequencies');
assert(sitemapSrc.includes('priority: 1.0'), 'sitemap.ts defines top priority 1.0 for homepage');

// Optional: If production build artifact exists, verify rendered sitemap.xml
const sitemapBodyPath = path.join(__dirname, '../.next/server/app/sitemap.xml.body');
if (fs.existsSync(sitemapBodyPath)) {
  const sitemapXml = fs.readFileSync(sitemapBodyPath, 'utf8');
  assert(sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'Build artifact sitemap has standard XML header');
  assert(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'Build artifact sitemap has urlset schema');
}

// 3. Verify Server Components & Metadata Exports across all public routes
const routesToCheck = [
  { path: 'app/page.tsx', hasMeta: true, name: 'Home page' },
  { path: 'app/[location]/page.tsx', hasGenMeta: true, hasNotFound: true, name: 'City landing page' },
  { path: 'app/[location]/[category]/page.tsx', hasGenMeta: true, hasNotFound: true, name: 'City + Category discovery page' },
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
  { path: 'app/rankings/[category]/[location]/page.tsx', hasGenMeta: true, name: 'Ranking board page' },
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
  if (route.hasNotFound) {
    assert(content.includes('notFound()'), `${route.name} guards invalid entities with notFound() to avoid soft 404s`);
  }
}

// 4. Verify ZERO duplicate <script type="application/ld+json"> in components/
function checkDirectoryForDuplicateSchemas(dirPath) {
  const files = fs.readdirSync(dirPath);
  let duplicateCount = 0;
  for (const file of files) {
    const full = path.join(dirPath, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      duplicateCount += checkDirectoryForDuplicateSchemas(full);
    } else if (file.endsWith('.tsx') || file.endsWith('.jsx')) {
      const code = fs.readFileSync(full, 'utf8');
      if (code.includes('type="application/ld+json"') || code.includes("type='application/ld+json'")) {
        console.error(`❌ Found duplicate JSON-LD script inside client component: ${full}`);
        duplicateCount++;
      }
    }
  }
  return duplicateCount;
}

const componentDuplicates = checkDirectoryForDuplicateSchemas(path.join(__dirname, '../components'));
assert(componentDuplicates === 0, `No duplicate application/ld+json script tags inside components/ directory (found: ${componentDuplicates})`);

// 5. Verify lib/seo/schema.ts implementation details
const schemaSourcePath = path.join(__dirname, '../lib/seo/schema.ts');
assert(fs.existsSync(schemaSourcePath), 'lib/seo/schema.ts source exists');

const schemaSrc = fs.readFileSync(schemaSourcePath, 'utf8');
assert(schemaSrc.includes('getSchemaTypeForCategory'), 'schema.ts exports getSchemaTypeForCategory');
assert(schemaSrc.includes('generateLocalBusinessSchema'), 'schema.ts exports generateLocalBusinessSchema');
assert(schemaSrc.includes('generateBreadcrumbSchema'), 'schema.ts exports generateBreadcrumbSchema');
assert(schemaSrc.includes('generateFAQSchema'), 'schema.ts exports generateFAQSchema');
assert(schemaSrc.includes('generateOrganizationSchema'), 'schema.ts exports generateOrganizationSchema');
assert(schemaSrc.includes('generateWebSiteSchema'), 'schema.ts exports generateWebSiteSchema');
assert(schemaSrc.includes('initialLocations.find'), 'generateLocalBusinessSchema looks up real city coordinates from database');
assert(schemaSrc.includes('business.rating > 0 && business.reviewCount && business.reviewCount > 0'), 'generateLocalBusinessSchema only outputs aggregateRating when genuine reviews exist');
assert(schemaSrc.includes('if (business.phone)'), 'generateLocalBusinessSchema only outputs telephone / CommunicateAction when phone exists');
assert(schemaSrc.includes('sameAs'), 'generateLocalBusinessSchema links social links and Google business URL into sameAs');

// 6. Verify Root Layout Schema & Head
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
