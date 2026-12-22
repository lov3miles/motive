import { useEffect, useRef, useState } from 'react';
import { contacts } from '@brand/site';
import { Logo } from './ui/Logo';
import { index } from './ui/Lines';
import { tgLink } from '../lib/links';
import { pageNav, type PageKind } from '../lib/pageNav';
import { useSection } from '../hooks/useSection';
import { LiquidNav } from './liquid/LiquidNav';

/** Шапка: логотип и стеклянное меню. При прокрутке логотип тоже встаёт на стекло. Над тёмными секциями стекло тёмное. */
export function Header({ kind }: { kind: PageKind }) {
  const nav = pageNav(kind);
  const at = useSection(nav.map((n) => n.href));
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
  const glass = solid && !open ? `glass ${dark ? 'glass-dark' : ''}` : '';

  return (
    <header data-ring={dark || open ? 'light' : undefined} className={`head fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${open ? 'bg-ink' : ''} ${ink}`}>
      <div className="wrap grid h-[var(--header-h)] grid-cols-12 items-center gap-x-[var(--gutter)]">
        <a
          href={kind === 'home' ? '#top' : '/'}
          className={`head-pill col-span-6 inline-flex min-h-[44px] items-center justify-self-start text-[26px] leading-none md:col-span-4 ${glass}`}
          aria-label={kind === 'home' ? 'MOTIVE, наверх' : 'MOTIVE, на главную'}
          onClick={() => setOpen(false)}
        >
          <Logo />
        </a>

        <div className="col-span-8 hidden justify-self-end md:block">
          <LiquidNav
            label="Основное"
            dark={dark}
            active={at}
            rest={nav.length - 1}
            items={nav.map((n) => ({
              href: n.href,
              icon: n.cta ? <span className="dot border-accent bg-accent" /> : undefined,
              label: n.short ? <><span className="lg:hidden">{n.short}</span><span className="hidden lg:inline">{n.label}</span></> : n.label,
            }))}
          />
        </div>

        <button
          ref={toggle}
          type="button"
          className={`head-pill head-pill-end col-span-6 flex h-11 items-center justify-end gap-3 justify-self-end md:hidden ${glass}`}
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
