import { useEffect, useState } from 'react';
import { BtnLink } from './ui/Btn';
import { toLead } from '../lib/bus';

/** Кнопка заявки на телефоне. Прячется там, где такая кнопка уже на экране: первый экран, цены, форма, подвал */
export function MobileBar({ label = 'Обсудить проект', interest }: { label?: string; interest?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const busy = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) busy.add(e.target);
        else busy.delete(e.target);
      }
      setShow(busy.size === 0);
    });
    document.querySelectorAll('#top, #prices, #contact, footer').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <aside aria-label="Быстрая заявка" data-mobilebar inert={!show} className={`bar sm:hidden ${show ? 'bar-on' : ''}`}>
      <BtnLink href="#contact" variant="accent" icon="right" onClick={interest ? toLead(interest) : undefined} className="w-full shadow-[0_12px_30px_-10px_rgb(0_0_0/0.6)]">
        {label}
      </BtnLink>
    </aside>
  );
}
