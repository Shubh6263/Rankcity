import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://rankcity.in';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/indore',
          '/bhopal',
          '/mumbai',
          '/bengaluru',
          '/delhi',
          '/*/*',
          '/business/*',
          '/categories',
          '/explore',
          '/how-it-works',
          '/pricing',
          '/for-business',
          '/add-business',
          '/emergency',
          '/contact',
          '/terms',
          '/privacy',
          '/refund-policy',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/publisher',
          '/publisher/*',
          '/account',
          '/account/*',
          '/saved',
          '/saved/*',
          '/claim/*',
          '/api/*',
          '/sign-in/*',
          '/sign-up/*',
          '/login/*',
        ],
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'Applebot', 'YandexBot'],
        allow: '/',
        disallow: [
          '/admin/*',
          '/publisher/*',
          '/account/*',
          '/saved/*',
          '/api/*',
          '/sign-in/*',
          '/sign-up/*',
          '/login/*',
        ],
      },
      // Modern AI Engines & LLM Web Search Crawlers (AEO / GEO Optimization)
      {
        userAgent: [
          'Google-Extended',
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'anthropic-ai',
          'cohere-ai',
          'meta-externalagent',
          'OAI-SearchBot',
          'Bytespider',
        ],
        allow: '/',
        disallow: [
          '/admin/*',
          '/publisher/*',
          '/account/*',
          '/saved/*',
          '/api/*',
          '/sign-in/*',
          '/sign-up/*',
          '/login/*',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
