import { useEffect, useState } from 'react';
import { toLead } from '../lib/bus';
import { pageNav, type PageKind } from '../lib/pageNav';
import { useSection } from '../hooks/useSection';
import { LiquidNav, type LiquidItem } from './liquid/LiquidNav';
import { Monitor, Plane, Ruble, WheelIcon } from './ui/Icons';

const look: Record<string, Pick<LiquidItem, 'icon' | 'play'> & { label: string }> = {
  works: { label: 'Работы', icon: <Monitor />, play: 'pop' },
  services: { label: 'Услуги', icon: <WheelIcon />, play: 'spin' },
  prices: { label: 'Цены', icon: <Ruble />, play: 'pop' },
  contact: { label: 'Заявка', icon: <Plane className="ico text-accent" />, play: 'fly' },
};

/** Стеклянная панель разделов на телефоне. Появляется после первого экрана, прячется, пока человек вписывает контакт */
export function MobileBar({ kind, interest }: { kind: PageKind; interest?: string }) {
  const nav = pageNav(kind);
  const at = useSection(nav.map((n) => n.href));
  const [show, setShow] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const f = () => {
      const field = document.activeElement?.id === 'lead-contact';
      setShow(scrollY > innerHeight * 0.6 && !field);
      const y = innerHeight - 40;
      setDark([...document.querySelectorAll('[data-theme="dark"]')].some((e) => {
        const r = e.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      }));
    };
    // focusout приходит раньше, чем курсор уйдёт из поля
    const later = () => setTimeout(f);
    f();
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    addEventListener('focusin', later);
    addEventListener('focusout', later);
    return () => {
      removeEventListener('scroll', f);
      removeEventListener('resize', f);
      removeEventListener('focusin', later);
      removeEventListener('focusout', later);
    };
  }, []);

  return (
    <div data-mobilebar data-ring={dark ? 'light' : undefined} inert={!show} className={`bar sm:hidden ${show ? 'bar-on' : ''}`}>
      <LiquidNav
        stacked
        label="Разделы"
        dark={dark}
        active={at}
        rest={nav.length - 1}
        items={nav.map((n) => ({ ...look[n.id], href: n.href, onClick: n.cta && interest ? toLead(interest) : undefined }))}
      />
    </div>
  );
}
