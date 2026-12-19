import { useEffect, useState } from 'react';
import { AnimatePresence, m } from "motion/react";
import { contacts } from '@brand/site';
import { TelegramLogo } from './ui/Icons';
import { tgLink } from '../lib/links';

/** Кнопка связи на телефоне: появляется после первого экрана, прячется у формы и в подвале */
export function MobileBar() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => {
      const contact = document.getElementById('contact');
      const pastHero = window.scrollY > window.innerHeight * 0.9;
      const atContact = contact ? contact.getBoundingClientRect().top < window.innerHeight : false;
      setShow(pastHero && !atContact);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('scroll', f);
      window.removeEventListener('resize', f);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <m.div
          data-mobilebar
          className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:hidden"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <a href={tgLink(contacts.telegram)} target="_blank" rel="noopener noreferrer" className="btn btn-accent w-full shadow-[0_12px_30px_-10px_rgb(0_0_0/0.6)]">
            <TelegramLogo />
            Написать в Telegram
          </a>
        </m.div>
      )}
    </AnimatePresence>
  );
}
