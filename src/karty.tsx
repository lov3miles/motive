import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import ServicePageView from './pages/ServicePage.tsx';
import { karty } from '@brand/pages';
import { trackContactLinks } from './lib/metrika';

trackContactLinks();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      {/* Если на устройстве выключена анимация, все переходы Motion становятся мгновенными */}
      <MotionConfig reducedMotion="user">
        <ServicePageView P={karty} />
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
);
