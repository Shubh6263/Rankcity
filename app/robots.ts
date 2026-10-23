import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://rankcity.in';

  // Comprehensive protection for internal, admin, user account, API, and auth routes
  const privateDisallow = [
    '/admin',
    '/admin/',
    '/publisher',
    '/publisher/',
    '/account',
    '/account/',
    '/saved',
    '/saved/',
    '/claim',
    '/claim/',
    '/api',
    '/api/',
    '/login',
    '/login/',
    '/sign-in',
    '/sign-in/',
    '/sign-up',
    '/sign-up/',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: privateDisallow,
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'Applebot', 'YandexBot', 'Baiduspider'],
        allow: '/',
        disallow: privateDisallow,
      },
      // Modern AI Engines & Generative LLM Search Crawlers (AEO / GEO Optimization)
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
          'Amazonbot',
          'Applebot-Extended',
          'CCBot',
          'DuckAssistBot',
        ],
        allow: '/',
        disallow: privateDisallow,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
