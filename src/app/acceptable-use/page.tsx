import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/acceptable-use',
  'Acceptable Use Policy | MODY AI',
  'Review the acceptable use rules for the MODY AI website and AI chat.',
);

export default function AcceptableUsePolicy() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Acceptable Use Policy</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>1. Prohibited Uses</h2>
        <p>You may use our site and services only for lawful purposes. You may not use our site:</p>
        <ul>
          <li>In any way that breaches any applicable local, national or international law or regulation.</li>
          <li>In any way that is unlawful or fraudulent, or has any unlawful or fraudulent purpose or effect.</li>
          <li>For the purpose of harming or attempting to harm minors in any way.</li>
          <li>To transmit, or procure the sending of, any unsolicited or unauthorised advertising or promotional material.</li>
        </ul>
        
        <h2>2. Content Standards</h2>
        <p>These content standards apply to any and all material which you contribute to our site and to any interactive services associated with it.</p>

        <h2>3. Suspension and Termination</h2>
        <p>We will determine, in our discretion, whether there has been a breach of this acceptable use policy through your use of our site. When a breach of this policy has occurred, we may take such action as we deem appropriate.</p>
      </main>
      <Footer />
    </div>
  );
}
