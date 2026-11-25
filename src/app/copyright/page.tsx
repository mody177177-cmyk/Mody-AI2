import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/copyright',
  'Copyright Notice | MODY AI',
  'Read the copyright and intellectual property notice for the MODY AI website.',
);

export default function CopyrightNotice() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Copyright Notice</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>1. Copyright Ownership</h2>
        <p>Copyright &copy; 2026 MODY AI. All Rights Reserved. The content, organization, graphics, design, compilation, magnetic translation, digital conversion and other matters related to the Site are protected under applicable copyrights, trademarks and other proprietary (including but not limited to intellectual property) rights.</p>
        
        <h2>2. Permitted Use</h2>
        <p>You may print or download portion of the materials from various areas of the Site solely for your own non-commercial use provided that you agree not to change or delete any copyright or proprietary notices from the materials.</p>

        <h2>3. Trademarks</h2>
        <p>MODY AI and our logo are our trademarks or registered trademarks. Other product and company names mentioned on the Site may be trademarks of their respective owners.</p>
      </main>
      <Footer />
    </div>
  );
}
