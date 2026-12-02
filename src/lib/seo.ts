import type { Metadata } from 'next';

export const SITE_URL = 'https://mody-ai.vercel.app';
export const SITE_NAME = 'MODY AI';
export const DEFAULT_DESCRIPTION =
  'MODY AI is an online assistant for questions, coding, writing, and ideas. Choose MODY Fast, MODY Thinking, or MODY Evil to match the task.';
export const SOCIAL_IMAGE = '/og-mody-ai.png';

export function createPageMetadata(
  path: string,
  title: string,
  description: string,
): Metadata {
  const canonical = new URL(path, SITE_URL);
  const image = {
    url: SOCIAL_IMAGE,
    width: 1200,
    height: 630,
    alt: 'MODY AI — free online AI chat for questions, coding, and ideas',
  };

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [SOCIAL_IMAGE],
    },
  };
}
