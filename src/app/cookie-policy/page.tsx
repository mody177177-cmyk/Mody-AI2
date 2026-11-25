import type { Metadata } from 'next';
import Navbar from '@/components/marketing/Navbar';
import Footer from '@/components/marketing/Footer';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata(
  '/cookie-policy',
  'Cookie Policy | MODY AI',
  'Learn about cookies and browser storage used by the MODY AI website.',
);

export default function CookiePolicy() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white pt-24">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12 prose prose-invert prose-p:text-white/60 prose-headings:text-white font-sans">
        <h1 className="text-4xl font-['Share_Tech_Mono'] mb-8">Cookie Policy</h1>
        <p className="text-sm text-white/40 mb-12">Last Updated: June 28, 2026</p>
        
        <h2>1. What Are Cookies</h2>
        <p>Cookies are small pieces of data stored on your device (computer or mobile device). We use them to remember your preferences and understand how you use our site.</p>
        
        <h2>2. How We Use Cookies</h2>
        <p>We use essential cookies to make our site work. With your consent, we may also use non-essential cookies to improve user experience and analyze website traffic.</p>

        <h2>3. Types of Cookies We Use</h2>
        <p>
          - <strong>Essential:</strong> Required for basic site functionality.<br/>
          - <strong>Analytics:</strong> Helps us understand how visitors interact with the website.<br/>
          - <strong>Preferences:</strong> Remembers your settings and choices.
        </p>

        <h2>4. Managing Cookies</h2>
        <p>You can manage your cookie preferences at any time using our Cookie Banner or through your browser settings.</p>
      </main>
      <Footer />
    </div>
  );
}
