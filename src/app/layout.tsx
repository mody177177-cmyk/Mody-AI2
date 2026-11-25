import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_IMAGE } from '@/lib/seo';
import './globals.css';

const pageTitle = 'MODY AI – Free AI Chatbot & Multiple AI Models Online';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: pageTitle,
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }],
    apple: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }],
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    title: pageTitle,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: SOCIAL_IMAGE,
        width: 1200,
        height: 630,
        alt: 'MODY AI — free online AI chat for questions, coding, and ideas',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: DEFAULT_DESCRIPTION,
    images: [SOCIAL_IMAGE],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
  themeColor: '#050505',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased tracking-tight">
        {/* Ambient blobs: Modern Dark Cinema (UI/UX Pro Max) */}
        <div className="ambient-blob ambient-blob-1" aria-hidden="true" />
        <div className="ambient-blob ambient-blob-2" aria-hidden="true" />
        <div className="ambient-blob ambient-blob-3" aria-hidden="true" />
        <ThemeProvider>{children}</ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
