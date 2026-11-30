import Header from '@/components/ui/Header';
import HeroSection from '@/components/ui/HeroSection';
import BackendStatusBanner from '@/components/ui/BackendStatusBanner';
import FeaturesSection from '@/components/ui/FeaturesSection';
import Footer from '@/components/ui/Footer';

/**
 * GrydFynd Landing Page (Phase 1)
 *
 * Phase 1 scope: Branding, product intro, responsive layout,
 * and a live backend connection status indicator.
 *
 * Customer marketplace and owner dashboard will be added
 * in Phase 5 and Phase 6 respectively.
 */
export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <BackendStatusBanner />
        <HeroSection />
        <FeaturesSection />
      </main>
      <Footer />
    </div>
  );
}
