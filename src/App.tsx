import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Works } from './components/Works';
import { Services } from './components/Services';
import { Pricing } from './components/Pricing';
import { Contact, Footer } from './components/Contact';
import { Stripes } from './components/ui/Stripes';
import { MobileBar } from './components/MobileBar';

export default function App() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-white">
        Перейти к содержанию
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Stripes className="pb-[clamp(5px,0.7vw,10px)]" />
        <Marquee />
        <Works />
        <Services />
        <Pricing />
        <Stripes className="pb-[clamp(5px,0.7vw,10px)]" />
        <Contact />
      </main>
      <Footer />
      <MobileBar />
    </>
  );
}
