import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { contacts, site, team } from './brand/site.ts';
import { plans } from './brand/offer.ts';

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Подставляет в index.html название и SEO из brand/site.ts, кладёт sitemap.xml и robots.txt */
function seo(): Plugin {
  const vars: Record<string, string> = {
    SITE_TITLE: esc(site.seo.title),
    SITE_DESCRIPTION: esc(site.seo.description),
    SITE_THEME: esc(site.seo.themeColor),
    SITE_URL: esc(site.url),
    SITE_NAME: esc(site.name),
    SITE_OG_ALT: esc(`${site.name}: ${site.tagline}`),
    SITE_JSONLD: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: site.name,
      url: `${site.url}/`,
      logo: `${site.url}/favicon.svg`,
      image: `${site.url}/og.jpg`,
      description: site.seo.description,
      areaServed: { '@type': 'Country', name: 'Россия' },
      email: contacts.email || undefined,
      sameAs: [`https://t.me/${contacts.telegram}`],
      makesOffer: plans.map((p) => ({
        '@type': 'Offer',
        name: `Тариф «${p.name}»`,
        description: p.for,
        priceSpecification: { '@type': 'PriceSpecification', minPrice: p.price, priceCurrency: 'RUB' },
      })),
    }).replace(/</g, '\\u003c'),
    // То же содержание обычным HTML — для поисковиков и браузеров без JavaScript
    SITE_NOSCRIPT: [
      `<h1>${esc(site.tagline)}</h1>`,
      `<p>${esc(site.seo.description)}</p>`,
      '<h2>Тарифы</h2><ul>',
      ...plans.map((p) => `<li><b>${esc(p.name)}</b>, от ${p.price.toLocaleString('ru-RU')} ₽: ${esc(p.for)}</li>`),
      '</ul><h2>Связаться</h2><ul>',
      ...team.map((t) => `<li>${esc(t.name)}: <a href="https://t.me/${t.telegram}">@${t.telegram}</a></li>`),
      contacts.email ? `<li><a href="mailto:${contacts.email}">${contacts.email}</a></li>` : '',
      '</ul>',
    ].join(''),
  };
  return {
    name: 'site-seo',
    transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/%(SITE_[A-Z_]+)%/g, (m, k) => vars[k] ?? m) },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.url}/</loc></url>\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`,
      });
    },
  };
}

/** Предзагрузка Inter Tight (латиница, кириллица, ₽) — заголовок и цены первого экрана не «прыгают» */
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const tags = Object.keys(ctx.bundle)
          .filter((f) => /inter-tight-(cyrillic|latin|ruble)-wght-normal.*\.woff2$/.test(f))
          .map((f) => ({
            tag: 'link',
            attrs: { rel: 'preload', href: `./${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head' as const,
          }));
        return { html, tags };
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seo(), preloadFonts()],
  base: './',
  resolve: { alias: { '@brand': fileURLToPath(new URL('./brand', import.meta.url)) } },
  build: { target: 'es2022' },
});
