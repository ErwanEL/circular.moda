import { MetadataRoute } from 'next';
import { getAllBlogArticles } from './lib/blog';
import { getProductIndex } from './lib/products';
import { sellerPath } from './lib/profile-identity';
import { supabase } from './lib/supabase';

import { siteOrigin as baseUrl } from './lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static routes with SEO-optimized priorities and change frequencies
  // Priority hierarchy: Homepage (1.0) > Main sections (0.9) > Category pages (0.8) > Individual pages (0.6-0.7)
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl + '/',
      changeFrequency: 'daily', // Homepage content updates frequently
      priority: 1.0, // Highest priority - always 1.0 for homepage
    },
    {
      url: `${baseUrl}/como-funciona`,
      changeFrequency: 'monthly', // Static informational page
      priority: 0.8, // Important but not as critical as main sections
    },
    {
      url: `${baseUrl}/products`,
      changeFrequency: 'daily', // New products added regularly
      priority: 0.9, // High priority - main product listing
    },
    {
      url: `${baseUrl}/instagram`,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/instalar`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blog`,
      changeFrequency: 'weekly', // New blog posts added weekly
      priority: 0.8, // Important content section
    },
  ];

  // Dynamic blog routes
  // Individual articles have lower priority than blog listing page
  let blogRoutes: MetadataRoute.Sitemap = [];
  try {
    const articles = await getAllBlogArticles();
    blogRoutes = articles.map((article) => ({
      url: `${baseUrl}/blog/${article.slug}`,
      lastModified: article.updatedAt
        ? new Date(article.updatedAt)
        : new Date(article.publishedAt),
      changeFrequency: 'weekly' as const, // Articles may be updated occasionally
      priority: 0.7, // Lower than blog listing (0.8) but still important
    }));
  } catch (error) {
    console.error('Error fetching blog articles for sitemap:', error);
  }

  // Let ISR retain the previous sitemap on a transient database failure.
  const products = await getProductIndex();
  const productRoutes: MetadataRoute.Sitemap = products.map(({ slug }) => ({
    url: `${baseUrl}/products/${slug}`,
    changeFrequency: 'weekly',
    priority: 0.6,
  }));
  const owners = [
    ...new Set(products.map((p) => p.owner).filter((id) => id != null)),
  ];
  const userRoutes: MetadataRoute.Sitemap = [];
  for (let start = 0; start < owners.length; start += 100) {
    const { data, error } = await supabase
      .from('users')
      .select('id,username')
      .in('id', owners.slice(start, start + 100));
    if (error) throw error;
    for (const user of data ?? []) {
      if (!user.username) continue;
      userRoutes.push({
        url: `${baseUrl}${sellerPath(user)}`,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  }

  return [...staticRoutes, ...blogRoutes, ...productRoutes, ...userRoutes];
}
