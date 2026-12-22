import { useEffect, useRef, useState } from 'react';
import { contacts } from '@brand/site';
import { Logo } from './ui/Logo';
import { index } from './ui/Lines';
import { tgLink } from '../lib/links';

type NavItem = { href: string; label: string; short?: string; cta?: boolean };

const homeNav: NavItem[] = [
  { href: '#works', label: 'Работы' },
  { href: '#services', label: 'Что делаем' },
  { href: '#prices', label: 'Цены' },
  { href: '#contact', label: 'Обсудить проект', short: 'Заявка', cta: true },
];

/** Меню страницы: на странице услуги «Что делаем» ведёт к своему блоку, на служебных всё ведёт на главную */
const navFor = (kind: PageKind) =>
  homeNav.map((n) => ({ ...n, href: kind === 'plain' ? `/${n.href}` : kind === 'service' && n.href === '#services' ? '#what' : n.href }));

export type PageKind = 'home' | 'service' | 'plain';

/** Шапка в духе сетки: логотип + пункты-колонки с кружком и линией. Над тёмными секциями — светлая. */
export function Header({ kind }: { kind: PageKind }) {
  const nav = navFor(kind);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [solid, setSolid] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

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
    const behind = [...document.querySelectorAll<HTMLElement>('[data-skip], main, footer, [data-mobilebar], [data-consent-host]')].filter((el) => !el.inert);
    behind.forEach((el) => (el.inert = true));
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    // Меню только для узких экранов: при повороте или растягивании окна закрываем его
    const mq = matchMedia('(min-width: 768px)');
    const wide = () => mq.matches && setOpen(false);
    window.addEventListener('keydown', k);
    mq.addEventListener('change', wide);
    return () => {
      document.documentElement.style.overflow = '';
      behind.forEach((el) => (el.inert = false));
      window.removeEventListener('keydown', k);
      mq.removeEventListener('change', wide);
    };
  }, [open]);

  const ink = dark || open ? 'text-white' : 'text-ink';
  const bg = open ? 'bg-ink' : solid ? (dark ? 'bg-ink/80 backdrop-blur-md' : 'bg-bg/80 backdrop-blur-md') : 'bg-transparent';

  return (
    <header data-ring={dark || open ? 'light' : undefined} className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${bg} ${ink}`}>
      <div className="wrap grid h-[var(--header-h)] grid-cols-12 items-center gap-x-[var(--gutter)]">
        <a
          href={kind === 'home' ? '#top' : '/'}
          className="col-span-6 inline-flex min-h-[44px] items-center justify-self-start text-[26px] leading-none md:col-span-4"
          aria-label={kind === 'home' ? 'MOTIVE, наверх' : 'MOTIVE, на главную'}
          onClick={() => setOpen(false)}
        >
          <Logo />
        </a>

        <nav aria-label="Основное" className="col-span-8 hidden h-full grid-cols-4 gap-x-[var(--gutter)] md:grid">
          {nav.map((n, i) => (
            <a key={n.href} href={n.href} className="group relative flex h-full items-center gap-3">
              <span className={`dot transition-colors duration-300 ${n.cta ? 'border-accent bg-accent' : 'group-hover:border-accent group-hover:bg-accent'}`} aria-hidden="true" />
              <span className="label whitespace-nowrap">
                {n.short ? (
                  <>
                    <span className="lg:hidden">{n.short}</span>
                    <span className="hidden lg:inline">{n.label}</span>
                  </>
                ) : (
                  n.label
                )}
              </span>
              <span aria-hidden="true" className="draw-x absolute inset-x-0 bottom-[10px] h-px bg-current opacity-30" style={{ animationDelay: `${200 + i * 80}ms` }} />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[10px] h-px origin-left scale-x-0 bg-current transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <button
          ref={toggle}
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

      <div id="mobile-menu" inert={!open} data-open={open || undefined} className="menu on-dark md:hidden">
        <nav aria-label="Меню" className="mt-2 flex flex-col">
          {nav.map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} style={index(i)} className="menu-item t-hero flex items-center justify-between border-b border-white/15 py-4 text-[clamp(28px,10vw,40px)] !leading-none">
              {n.short ?? n.label}
              <span className={`dot !h-3 !w-3 ${n.cta ? 'border-accent bg-accent' : ''}`} aria-hidden="true" />
            </a>
          ))}
        </nav>
        <a href={tgLink(contacts.telegram)} target="_blank" rel="noopener noreferrer" className="btn btn-accent mt-auto w-full shrink-0">
          Написать в Telegram
        </a>
      </div>
    </header>
  );
}
