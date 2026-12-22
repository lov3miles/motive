import type { ReactNode } from 'react';
import { Consent } from './Consent';
import { Footer } from './Footer';
import type { PageKind } from '../lib/pageNav';
import { Header } from './Header';
import { MobileBar } from './MobileBar';

/** Каркас любой страницы: шапка, содержание, подвал и плавающие элементы */
export function Shell({ kind, path, bar, children }: { kind: PageKind; path?: string; bar?: { interest?: string }; children: ReactNode }) {
  return (
    <>
      <a href="#main" data-skip className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-white">
        Перейти к содержанию
      </a>
      <Header kind={kind} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer path={path} />
      {bar && <MobileBar kind={kind} {...bar} />}
      <Consent />
    </>
  );
}
