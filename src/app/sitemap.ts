import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

const publicPages = [
  { path: '/', priority: 1, changeFrequency: 'weekly' as const },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/cookie-policy', priority: 0.2, changeFrequency: 'yearly' as const },
  { path: '/acceptable-use', priority: 0.2, changeFrequency: 'yearly' as const },
  { path: '/copyright', priority: 0.2, changeFrequency: 'yearly' as const },
  { path: '/legal', priority: 0.2, changeFrequency: 'yearly' as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map(({ path, priority, changeFrequency }) => ({
    url: path === '/' ? SITE_URL : new URL(path, SITE_URL).toString(),
    changeFrequency,
    priority,
  }));
}
