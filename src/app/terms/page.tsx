import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/terms',
  'Terms of Use | MODY AI',
  'Review the terms for using the MODY AI website and online AI chat.',
);

export default function TermsOfUse() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Terms of Use</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing and using MODY AI, you accept and agree to be bound by the terms and provision of this agreement.</p>
        
        <h2>2. Description of Service</h2>
        <p>MODY AI provides advanced AI models and interfaces. You agree to use these services responsibly and legally.</p>

        <h2>3. User Conduct</h2>
        <p>You agree not to use the service for any unlawful purpose or in any way that interrupts, damages, or impairs the service.</p>
        
        <h2>4. Intellectual Property</h2>
        <p>All content included on this site, such as text, graphics, logos, button icons, images, is the property of MODY AI or its content suppliers.</p>

        <h2>5. Limitation of Liability</h2>
        <p>MODY AI shall not be liable for any indirect, incidental, special, consequential or punitive damages resulting from your use of the service.</p>
      </main>
      <Footer />
    </div>
  );
}
