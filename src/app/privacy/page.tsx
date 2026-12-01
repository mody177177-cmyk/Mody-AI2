import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/privacy',
  'Privacy Policy | MODY AI',
  'Read how MODY AI handles information when you use the website and AI chat service.',
);

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Privacy Policy</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>1. Introduction</h2>
        <p>Welcome to MODY AI. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you as to how we look after your personal data when you visit our website.</p>
        
        <h2>2. Data We Collect</h2>
        <p>We may collect, use, store and transfer different kinds of personal data about you which we have grouped together as follows: Identity Data, Contact Data, Technical Data, Usage Data.</p>

        <h2>3. How We Use Your Data</h2>
        <p>We will only use your personal data when the law allows us to. Most commonly, we will use your personal data to provide and maintain our Service, notify you about changes, and provide customer support.</p>
        <p>When you use AI chat or coding features, your prompts and attachments may be sent to third-party AI providers configured for MODY AI, including FreeModel, to generate responses. Please avoid sharing sensitive or confidential information. Those providers&apos; own privacy and processing terms may also apply.</p>
        
        <h2>4. Data Security</h2>
        <p>We use technical and organizational measures designed to protect personal data from loss, unauthorized access, alteration, or disclosure. No method of transmission or storage is completely secure.</p>

        <h2>5. Contact Us</h2>
        <p>If you have any questions about this privacy policy or our privacy practices, please contact us at mody177177@gmail.com.</p>
      </main>
      <Footer />
    </div>
  );
}
