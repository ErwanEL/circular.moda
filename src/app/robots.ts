import { MetadataRoute } from 'next';

import { siteOrigin as baseUrl } from './lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/image?', '/_next/static/'],
        disallow: ['/api/', '/_next/', '/admin/', '/me/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
