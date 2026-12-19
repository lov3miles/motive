import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Works } from './components/Works';
import { Services } from './components/Services';
import { Pricing } from './components/Pricing';
import { Contact } from './components/Contact';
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
        <Marquee />
        <Works />
        <Services />
        <Pricing />
      </main>
      <Contact />
      <MobileBar />
    </>
  );
}
