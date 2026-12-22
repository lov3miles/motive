import { nav } from '@brand/nav';
import { site } from '@brand/site';
import { legalReady } from '@brand/legal';
import { emit } from '../lib/bus';

const item = 'ulink inline-flex min-h-[44px] items-center hover:text-white';

/** Подвал: одна строка под заявкой, в том же чёрном экране. path — текущая страница, на неё не ссылаемся */
export function Footer({ path }: { path?: string }) {
  return (
    <footer data-theme="dark" className="bg-ink text-white">
      <div className="wrap label text-white/60">
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-white/15 py-5">
          <span>© {site.year} {site.name}</span>
          <nav aria-label="Услуги" className="order-first flex w-full flex-wrap items-center gap-x-6 border-b border-white/15 pb-3 xl:order-none xl:w-auto xl:border-0 xl:pb-0">
            {nav.filter((p) => p.path !== path).map((p) => (
              <a key={p.path} href={`/${p.path}/`} className={item}>{p.crumb}</a>
            ))}
          </nav>
          <span className="flex flex-wrap gap-x-6">
            {legalReady && <a href="/privacy/" className={item}>Персональные данные</a>}
            {!!site.metrika && site.metrikaConsent && (
              <button type="button" onClick={() => emit('consent:open', undefined)} className={`label ${item}`}>Статистика</button>
            )}
            <a href="#top" className={item}>
              Наверх <span aria-hidden="true">&nbsp;↑</span>
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
