import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/legal',
  'Legal Contact | MODY AI',
  'Find contact information for legal inquiries and policy questions about MODY AI.',
);

export default function LegalContact() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Legal Contact</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>Contact Information</h2>
        <p>For any legal inquiries, compliance issues, or questions regarding our terms and policies, please direct your communication to our legal department.</p>
        
        <div className="bg-white/5 p-6 rounded-xl border border-white/10 not-prose mt-8">
          <p className="text-white/70 mb-2"><strong>Email:</strong> mody177177@gmail.com</p>
          <p className="text-white/70 mb-2"><strong>Organization:</strong> MODY AI</p>
          <p className="text-white/40 text-sm mt-4">We aim to respond to all legal inquiries within 48-72 business hours.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
