import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { contacts, site, team } from './brand/site.ts';
import { plans } from './brand/offer.ts';
import { pages } from './brand/pages.ts';

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Подставляет в index.html название и SEO из brand/site.ts, кладёт sitemap.xml и robots.txt */
function seo(): Plugin {
  const metrika = site.metrika
      ? `<script>(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');ym(${site.metrika},'init',{webvisor:true,clickmap:true,accurateTrackBounce:true,trackLinks:true});</script>`
      : '';
  // Пиксель для браузеров без JavaScript: внутри <noscript> в <head> такое нельзя, поэтому он в <body>
  const metrikaPixel = site.metrika
    ? `<noscript><div><img src="https://mc.yandex.ru/watch/${site.metrika}" style="position:absolute;left:-9999px" alt="" /></div></noscript>`
    : '';
  const contactsHtml = [
    '<h2>Связаться</h2><ul>',
    ...team.map((t) => `<li>${esc(t.name)}: <a href="https://t.me/${t.telegram}">@${t.telegram}</a></li>`),
    contacts.email ? `<li><a href="mailto:${contacts.email}">${contacts.email}</a></li>` : '',
    '</ul>',
  ].join('');
  const plansHtml = [
    '<h2>Тарифы</h2><ul>',
    ...plans.map((p) => `<li><b>${esc(p.name)}</b>, от ${p.price.toLocaleString('ru-RU')} ₽: ${esc(p.for)}</li>`),
    '</ul>',
  ].join('');
  const vars: Record<string, string> = {
    SITE_CANONICAL: `${esc(site.url)}/`,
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
    SITE_METRIKA: metrika,
    SITE_METRIKA_PIXEL: metrikaPixel,
    SITE_NOSCRIPT: [
      `<h1>${esc(site.tagline)}</h1>`,
      `<p>${esc(site.seo.description)}</p>`,
      plansHtml,
      contactsHtml,
    ].join(''),
  };

  /** Свои title, описание, canonical, разметка и текст без JavaScript для каждой отдельной страницы */
  const byPath = new Map<string, Record<string, string>>(
    pages.map((pg) => {
      const url = `${site.url}/${pg.path}/`;
      const list = (title: string, items: readonly { title: string; line: string }[]) =>
        `<h2>${esc(title)}</h2><ul>${items.map((x) => `<li><b>${esc(x.title)}</b>: ${esc(x.line)}</li>`).join('')}</ul>`;
      return [
        `/${pg.path}/index.html`,
        {
          ...vars,
          SITE_TITLE: esc(pg.seo.title),
          SITE_DESCRIPTION: esc(pg.seo.description),
          SITE_CANONICAL: esc(url),
          SITE_JSONLD: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Service',
                name: pg.h1,
                serviceType: pg.crumb,
                url,
                description: pg.seo.description,
                areaServed: { '@type': 'Country', name: 'Россия' },
                provider: { '@type': 'ProfessionalService', name: site.name, url: `${site.url}/` },
                offers: pg.offer
                  ? { '@type': 'Offer', name: pg.offer.name, priceSpecification: { '@type': 'PriceSpecification', minPrice: pg.offer.price, priceCurrency: 'RUB' } }
                  : undefined,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: site.name, item: `${site.url}/` },
                  { '@type': 'ListItem', position: 2, name: pg.crumb, item: url },
                ],
              },
              {
                '@type': 'FAQPage',
                mainEntity: pg.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
              },
            ],
          }).replace(/</g, '\\u003c'),
          SITE_NOSCRIPT: [
            `<p><a href="/">${esc(site.name)}</a> / ${esc(pg.crumb)}</p>`,
            `<h1>${esc(pg.h1)}</h1>`,
            `<p>${esc(pg.lead)}</p>`,
            list(pg.channels.kicker, pg.channels.items),
            list('Что делаем', pg.work.items),
            list('Как работаем', pg.steps.items),
            pg.offer
              ? `<h2>Цена</h2><p><b>${esc(pg.offer.name)}</b>, от ${pg.offer.price.toLocaleString('ru-RU')} ₽: ${esc(pg.offer.for)}</p><ul>${pg.offer.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
              : plansHtml,
            `<h2>Частые вопросы</h2>${pg.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}`,
            contactsHtml,
          ].join(''),
        },
      ];
    }),
  );
  return {
    name: 'site-seo',
    transformIndexHtml: {
      order: 'pre',
      handler: (html, ctx) => {
        const v = byPath.get(ctx.path) ?? vars;
        return html.replace(/%(SITE_[A-Z_]+)%/g, (m, k) => v[k] ?? m);
      },
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.url}/</loc></url>\n${pages.map((pg) => `  <url><loc>${site.url}/${pg.path}/</loc></url>\n`).join('')}</urlset>\n`,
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
            attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head' as const,
          }));
        return { html, tags };
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seo(), preloadFonts()],
  // Сайт живёт в корне домена: так ссылки на картинки и шрифты одинаково работают и на главной, и на /reklama/
  base: '/',
  resolve: { alias: { '@brand': fileURLToPath(new URL('./brand', import.meta.url)) } },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        ...Object.fromEntries(pages.map((pg) => [pg.path, fileURLToPath(new URL(`./${pg.path}/index.html`, import.meta.url))])),
      },
    },
  },
});
