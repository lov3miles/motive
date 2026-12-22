import { homeFaq } from '@brand/faq';
import { Contact } from './components/Contact';
import { Faq } from './components/Faq';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Pricing } from './components/Pricing';
import { Services } from './components/Services';
import { Shell } from './components/Shell';
import { Works } from './components/Works';
import { BtnLink } from './components/ui/Btn';
import { Stripes } from './components/ui/Stripes';
import { home } from '@brand/home';

export default function App() {
  return (
    <Shell kind="home" bar={{}}>
      <Hero h1Lines={home.h1Lines} lead={home.lead} facts={home.facts}>
        <BtnLink href="#contact" variant="dark" icon="right">Обсудить проект</BtnLink>
        <BtnLink href="#works" variant="glass">Посмотреть работы</BtnLink>
      </Hero>
      <Stripes />
      <Marquee />
      <Works n="01" />
      <Services n="02" />
      <Pricing n="03" />
      <Faq n="04" items={homeFaq} />
      <Stripes />
      <Contact n="05" />
    </Shell>
  );
}
