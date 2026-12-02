import type { Metadata } from 'next';
import CookieBanner from '@/components/ui/CookieBanner';
import FAQ from '@/components/marketing/FAQ';
import Features from '@/components/marketing/Features';
import Footer from '@/components/marketing/Footer';
import Hero from '@/components/marketing/Hero';
import Navbar from '@/components/marketing/Navbar';
import SeoContent from '@/components/marketing/SeoContent';
import { createPageMetadata, DEFAULT_DESCRIPTION, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/',
  'MODY AI — Questions, Code, and Ideas',
  DEFAULT_DESCRIPTION,
);

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'MODY AI',
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
};

const applicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MODY AI',
  applicationCategory: 'WebApplication',
  operatingSystem: 'Any',
  url: 'https://mody-ai.vercel.app/chat',
  description: 'An online assistant for questions, coding, writing, and ideas with MODY Fast, MODY Thinking, and MODY Evil.',
};

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([websiteSchema, applicationSchema]).replace(/</g, '\\u003c'),
        }}
      />
      <Navbar />
      <main className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white">
        <Hero />
        <Features />
        <SeoContent />
        <FAQ />
      </main>
      <Footer />
      <CookieBanner />
    </>
  );
}
