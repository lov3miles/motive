/** Проверяет готовую сборку в dist. Перед запуском нужен npm run build. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { legalReady } from '../brand/legal.ts';
import { nav } from '../brand/nav.ts';
import { pages } from '../brand/pages/index.ts';
import { site } from '../brand/site.ts';

const dist = new URL('../dist/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, dist), 'utf8');
const all = ['index.html', ...pages.map((p) => `${p.path}/index.html`)];
const files = [...all, '404.html', ...(legalReady ? ['privacy/index.html'] : [])];
const text = (html: string) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('список страниц в подвале совпадает с собранными', () => {
  assert.deepEqual(nav.map((n) => [n.path, n.crumb]).sort(), pages.map((p) => [p.path, p.crumb]).sort());
});

for (const f of files) {
  test(`${f}: текст в HTML, один h1, нет заглушек`, () => {
    const html = read(f);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
    assert.doesNotMatch(html, /<!--(app|head)-->|undefined|\[object|NaN/);
    assert.doesNotMatch(html, /mc\.yandex/, 'Метрика не должна грузиться до согласия');
  });
}

test('на каждой странице услуги в HTML есть все вопросы и ответы', () => {
  for (const p of pages) {
    const t = text(read(`${p.path}/index.html`)).replace(/\u00a0/g, ' ').replace(/ /g, '');
    for (const { q, a } of p.faq) {
      for (const s of [q, a]) assert.ok(t.includes(s.replace(/[\u00a0 ]/g, '').replace(/&/g, '&amp;')), `${p.path}: нет «${s}»`);
    }
  }
});

test('title, описание и canonical у страниц свои, длина в пределах сниппета', () => {
  const seen = new Set<string>();
  for (const f of all) {
    const html = read(f);
    const title = html.match(/<title>([^<]+)/)![1];
    const desc = html.match(/name="description" content="([^"]+)/)![1];
    const canon = html.match(/rel="canonical" href="([^"]+)/)![1];
    assert.ok(canon.startsWith(site.url) && canon.endsWith('/'), canon);
    assert.ok(title.length <= 85, `${f}: title ${title.length}`);
    assert.ok(desc.length >= 90 && desc.length <= 240, `${f}: описание ${desc.length}`);
    for (const v of [title, desc, canon]) {
      assert.ok(!seen.has(v), `повтор: ${v}`);
      seen.add(v);
    }
  }
});

test('Schema.org разбирается, картинки превью и логотип на месте', () => {
  for (const f of all) {
    const html = read(f);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    assert.ok(ld['@graph'].length >= 3);
    const og = html.match(/og:image" content="([^"]+)/)![1];
    assert.ok(existsSync(new URL(og.replace(`${site.url}/`, ''), dist)), og);
  }
  assert.ok(existsSync(new URL('logo.png', dist)));
});

test('внутренние ссылки ведут на существующие страницы и якоря', () => {
  for (const f of files) {
    for (const [, href] of read(f).matchAll(/<a [^>]*href="([^"]+)"/g)) {
      if (!/^[/#]/.test(href)) continue;
      const [path, hash] = href.split('#');
      const target = path === '' ? f : `${path.slice(1)}index.html`;
      assert.ok(existsSync(new URL(target, dist)), `${f}: ${href}`);
      // #top браузер понимает сам, даже без такого элемента
      if (hash && hash !== 'top') assert.ok(read(target).includes(`id="${hash}"`), `${f}: нет якоря ${href}`);
    }
  }
});

test('sitemap совпадает со страницами, 404 закрыта от индекса', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)/g)].map((m) => m[1]).sort();
  const want = [`${site.url}/`, ...pages.map((p) => `${site.url}/${p.path}/`), ...(legalReady ? [`${site.url}/privacy/`] : [])].sort();
  assert.deepEqual(locs, want);
  assert.match(read('404.html'), /name="robots" content="noindex"/);
});
