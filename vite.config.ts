import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { site } from './brand/site.ts';

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Подставляет в index.html название и SEO из brand/site.ts, кладёт sitemap.xml и robots.txt */
function seo(): Plugin {
  const vars: Record<string, string> = {
    SITE_TITLE: esc(site.seo.title),
    SITE_DESCRIPTION: esc(site.seo.description),
    SITE_THEME: esc(site.seo.themeColor),
    SITE_URL: esc(site.url),
    SITE_NAME: esc(site.name),
    SITE_JSONLD: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.name,
      url: `${site.url}/`,
      description: site.seo.description,
    }).replace(/</g, '\\u003c'),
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

/** Предзагрузка кириллицы Manrope — заголовок первого экрана не «прыгает» */
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const tags = Object.keys(ctx.bundle)
          .filter((f) => /inter-tight-(cyrillic|latin)-wght-normal.*\.woff2$/.test(f))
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
