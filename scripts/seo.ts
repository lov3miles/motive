/**
 * Всё, что видят поисковики и превью ссылок: <head> каждой страницы, Schema.org, sitemap.xml и robots.txt.
 * Тексты берутся из brand/, здесь только разметка. Подключается в vite.config.ts.
 */
import type { Plugin } from 'vite';
import { homeFaq } from '../brand/faq.ts';
import { legalReady } from '../brand/legal.ts';
import { plans } from '../brand/offer.ts';
import { pages } from '../brand/pages/index.ts';
import { contacts, site, team } from '../brand/site.ts';

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const org = `${site.url}/#org`;

type Head = {
  title: string;
  description: string;
  /** Адрес страницы. Нет — страницу не индексируем (404) */
  url?: string;
  og?: string;
  ogAlt?: string;
  graph?: object[];
};

const offer = (name: string, description: string, price: number) => ({
  '@type': 'Offer',
  name,
  description,
  priceSpecification: { '@type': 'PriceSpecification', minPrice: price, priceCurrency: 'RUB' },
});
const faq = (items: readonly { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

/** Файл страницы → что положить в <head> */
export const heads: Record<string, Head> = {
  '/index.html': {
    ...site.seo,
    url: `${site.url}/`,
    og: 'og.jpg',
    ogAlt: `${site.name}: ${site.tagline}`,
    graph: [
      {
        '@type': 'Organization',
        '@id': org,
        name: site.name,
        url: `${site.url}/`,
        logo: `${site.url}/logo.png`,
        image: `${site.url}/og.jpg`,
        description: site.seo.description,
        areaServed: { '@type': 'Country', name: 'Россия' },
        email: contacts.email || undefined,
        sameAs: team.map((t) => `https://t.me/${t.telegram}`),
        makesOffer: plans.map((p) => offer(`Тариф «${p.name}»`, p.for, p.price)),
      },
      { '@type': 'WebSite', '@id': `${site.url}/#site`, name: site.name, url: `${site.url}/`, inLanguage: 'ru', publisher: { '@id': org } },
      faq(homeFaq),
    ],
  },
  ...Object.fromEntries(
    pages.map((pg) => {
      const url = `${site.url}/${pg.path}/`;
      return [
        `/${pg.path}/index.html`,
        {
          ...pg.seo,
          url,
          og: `og-${pg.path}.jpg`,
          ogAlt: `${site.name}: ${pg.h1}`,
          graph: [
            {
              '@type': 'Service',
              name: pg.h1,
              serviceType: pg.crumb,
              url,
              description: pg.seo.description,
              areaServed: { '@type': 'Country', name: 'Россия' },
              provider: { '@type': 'Organization', '@id': org, name: site.name, url: `${site.url}/` },
              offers: pg.offer ? offer(pg.offer.name, pg.offer.for, pg.offer.price) : undefined,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: site.name, item: `${site.url}/` },
                { '@type': 'ListItem', position: 2, name: pg.crumb, item: url },
              ],
            },
            faq(pg.faq),
          ],
        } satisfies Head,
      ];
    }),
  ),
  '/privacy/index.html': { title: `Персональные данные | ${site.name}`, description: 'Какие данные собирает сайт и как их удалить.', url: `${site.url}/privacy/` },
  '/404.html': { title: `Страницы нет | ${site.name}`, description: 'Такой страницы нет. Вернитесь на главную.' },
};

export function headHtml(h: Head): string {
  const t = esc(h.title);
  const d = esc(h.description);
  const img = `${site.url}/${h.og ?? 'og.jpg'}`;
  return [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />',
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta name="theme-color" content="${site.seo.themeColor}" />`,
    '<meta name="color-scheme" content="light" />',
    h.url ? `<link rel="canonical" href="${h.url}" />` : '<meta name="robots" content="noindex" />',
    '<link rel="icon" href="/favicon.ico" sizes="32x32" />',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    ...(h.url
      ? [
          '<meta property="og:type" content="website" />',
          '<meta property="og:locale" content="ru_RU" />',
          `<meta property="og:site_name" content="${esc(site.name)}" />`,
          `<meta property="og:url" content="${h.url}" />`,
          `<meta property="og:title" content="${t}" />`,
          `<meta property="og:description" content="${d}" />`,
          `<meta property="og:image" content="${img}" />`,
          '<meta property="og:image:width" content="1200" />',
          '<meta property="og:image:height" content="630" />',
          `<meta property="og:image:alt" content="${esc(h.ogAlt ?? site.name)}" />`,
          '<meta name="twitter:card" content="summary_large_image" />',
        ]
      : []),
    h.graph ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': h.graph }).replace(/</g, '\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
}

/** Адреса для поисковиков: всё, кроме 404 и ещё не готовой политики */
export const publicUrls = Object.entries(heads)
  .filter(([file, h]) => h.url && (legalReady || !file.startsWith('/privacy')))
  .map(([, h]) => h.url!);

export function seo(): Plugin {
  return {
    name: 'site-seo',
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => html.replace('<!--head-->', () => headHtml(heads[ctx.path] ?? heads['/index.html'])) },
    generateBundle() {
      if (this.environment.name !== 'client') return;
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicUrls.map((u) => `  <url><loc>${u}</loc></url>\n`).join('')}</urlset>\n`,
      });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n` });
    },
  };
}
