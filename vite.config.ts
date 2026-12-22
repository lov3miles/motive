import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { legalReady } from './brand/legal.ts';
import { nav } from './brand/nav.ts';
import { seo } from './scripts/seo.ts';

const file = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Предзагрузка Inter Tight (латиница и кириллица; ₽ весит 1 КБ и вшит в стили) — заголовок и цены первого экрана не «прыгают» */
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
            attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head' as const,
          }));
        return { html, tags };
      },
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), seo(), preloadFonts()],
  // Сайт живёт в корне домена: так ссылки на картинки и шрифты одинаково работают и на главной, и на /reklama/
  base: '/',
  resolve: { alias: { '@brand': file('./brand') } },
  build: {
    target: 'es2022',
    copyPublicDir: !isSsrBuild,
    rollupOptions: isSsrBuild
      ? {}
      : {
          input: {
            main: file('./index.html'),
            404: file('./404.html'),
            ...(legalReady ? { privacy: file('./privacy/index.html') } : {}),
            ...Object.fromEntries(nav.map((p) => [p.path, file(`./${p.path}/index.html`)])),
          },
        },
  },
}));
