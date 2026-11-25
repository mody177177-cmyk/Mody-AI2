import type { Metadata } from 'next';

export const SITE_URL = 'https://mody-ai.vercel.app';
export const SITE_NAME = 'MODY AI';
export const DEFAULT_DESCRIPTION =
  'Chat with AI for free using MODY AI. Explore multiple configured AI models in one workspace, get coding help, ask questions, write, and brainstorm online.';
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
