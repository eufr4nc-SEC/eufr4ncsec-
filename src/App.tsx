import { useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { TrainingLabs } from './components/TrainingLabs';
import { ProfileSection } from './components/ProfileSection';
import { Capabilities } from './components/Capabilities';
import { FieldNotes } from './components/FieldNotes';
import { SecurityWorkbench } from './components/SecurityWorkbench';
import { KnowledgeFaq } from './components/KnowledgeFaq';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';

export default function App() {
  useEffect(() => {
    const currentUrl = `${window.location.origin}${window.location.pathname}`;
    const canonical = document.getElementById('canonical-link');
    if (canonical) {
      canonical.setAttribute('href', currentUrl);
    }

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', currentUrl);
  }, []);

  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#070B09] text-[#E6F2EA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#22C55E] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#041108]"
      >
        Skip to main content
      </a>

      <Header onNavigate={handleNavigate} />

      <main id="main-content">
        <Hero onNavigate={handleNavigate} />
        <TrainingLabs />
        <ProfileSection />
        <FieldNotes />
        <SecurityWorkbench />
        <Capabilities />
        <KnowledgeFaq />
        <ContactSection />
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
