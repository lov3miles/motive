import { useEffect, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { contacts } from '@brand/site';
import { Logo } from './ui/Logo';
import { tgLink } from '../lib/links';

const homeNav = [
  { href: '#works', label: 'Работы' },
  { href: '#services', label: 'Что делаем' },
  { href: '#prices', label: 'Цены' },
  { href: '#contact', label: 'Обсудить проект', cta: true },
];

const EASE = [0.16, 1, 0.3, 1] as const;

/** Шапка в духе сетки: логотип + пункты-колонки с кружком и линией. Над тёмными секциями — светлая. */
export function Header({ home }: { home?: string } = {}) {
  // На отдельной странице логотип ведёт на главную, а «Что делаем» — к своему блоку
  const nav = home ? homeNav.map((n) => (n.href === '#services' ? { ...n, href: '#what' } : n)) : homeNav;
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [solid, setSolid] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const f = () => {
      const y = 32;
      const over = [...document.querySelectorAll<HTMLElement>('[data-theme="dark"]')].some((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
      setDark(over);
      setSolid(window.scrollY > 40);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('scroll', f);
      window.removeEventListener('resize', f);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = 'hidden';
    // Всё под меню недоступно с клавиатуры, пока оно открыто
    const behind = [...document.querySelectorAll<HTMLElement>('main, #contact, [data-mobilebar]')];
    behind.forEach((el) => el.setAttribute('inert', ''));
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    // Меню только для узких экранов: при повороте или растягивании окна закрываем его
    const mq = matchMedia('(min-width: 768px)');
    const wide = () => mq.matches && setOpen(false);
    window.addEventListener('keydown', k);
    mq.addEventListener('change', wide);
    return () => {
      document.documentElement.style.overflow = '';
      behind.forEach((el) => el.removeAttribute('inert'));
      window.removeEventListener('keydown', k);
      mq.removeEventListener('change', wide);
    };
  }, [open]);

  const ink = dark || open ? 'text-white' : 'text-ink';
  const bg = open ? 'bg-ink' : solid ? (dark ? 'bg-ink/80 backdrop-blur-md' : 'bg-bg/80 backdrop-blur-md') : 'bg-transparent';

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${bg} ${ink}`}>
      <div className="wrap grid h-[var(--header-h)] grid-cols-12 items-center gap-x-[var(--gutter)]">
        <a href={home ?? '#top'} className="col-span-6 inline-flex min-h-[44px] items-center justify-self-start text-[26px] leading-none md:col-span-4" aria-label={home ? 'MOTIVE — на главную' : 'MOTIVE — наверх'} onClick={() => setOpen(false)}>
          <Logo />
        </a>

        <nav aria-label="Основное" className="col-span-8 hidden h-full grid-cols-4 gap-x-[var(--gutter)] md:grid">
          {nav.map((n, i) => (
            <a key={n.href} href={n.href} className="group relative flex h-full items-center gap-3">
              <span className={`dot transition-colors duration-300 ${n.cta ? 'border-accent bg-accent' : 'group-hover:border-accent group-hover:bg-accent'}`} aria-hidden="true" />
              <span className="label whitespace-nowrap">{n.cta ? <><span className="lg:hidden">Заявка</span><span className="hidden lg:inline">{n.label}</span></> : n.label}</span>
              <m.span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-[10px] h-px origin-left bg-current opacity-30"
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.2, ease: EASE, delay: 0.2 + i * 0.08 }}
              />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[10px] h-px origin-left scale-x-0 bg-current transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <button
          type="button"
          className="col-span-6 flex h-11 items-center justify-end gap-3 justify-self-end md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="label">{open ? 'Закрыть' : 'Меню'}</span>
          <span className="relative block h-[10px] w-6" aria-hidden="true">
            <span className={`absolute left-0 top-0 h-px w-full bg-current transition-transform duration-300 ${open ? 'translate-y-[5px] rotate-45' : ''}`} />
            <span className={`absolute bottom-0 left-0 h-px w-full bg-current transition-transform duration-300 ${open ? '-translate-y-[4px] -rotate-45' : ''}`} />
          </span>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="fixed inset-x-0 bottom-0 top-[var(--header-h)] flex flex-col bg-ink px-[var(--gutter)] pb-[max(24px,env(safe-area-inset-bottom))] text-white md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <nav aria-label="Меню" className="mt-6 flex flex-col">
              {nav.map((n, i) => (
                <m.a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="t-hero flex items-center justify-between border-b border-white/15 py-4 !text-[40px] !leading-none"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.15 + i * 0.06 }}
                >
                  {n.label.replace('Обсудить проект', 'Заявка')}
                  <span className={`dot !h-3 !w-3 ${n.cta ? 'border-accent bg-accent' : ''}`} aria-hidden="true" />
                </m.a>
              ))}
            </nav>
            <a href={tgLink(contacts.telegram)} target="_blank" rel="noopener noreferrer" className="btn btn-accent mt-auto w-full">
              Написать в Telegram
            </a>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
