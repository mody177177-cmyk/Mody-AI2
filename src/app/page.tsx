import Navbar from '@/components/marketing/Navbar';
import Hero from '@/components/marketing/Hero';
import Features from '@/components/marketing/Features';
import FAQ from '@/components/marketing/FAQ';
import Footer from '@/components/marketing/Footer';
import CookieBanner from '@/components/ui/CookieBanner';
import UpdatePopup from '@/components/ui/UpdatePopup';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white">
      <Navbar />
      <Hero />
      <Features />
      <FAQ />
      <Footer />
      <CookieBanner />
      <UpdatePopup />
    </main>
  );
}
