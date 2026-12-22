import { lazy, Suspense, useRef, useState, type MouseEvent } from 'react';
import { projects, type Project } from '@brand/projects';
import { ErrorBoundary } from './ErrorBoundary';
import { Kicker, Lines } from './ui/Lines';
import { Feed, IPhone, MacBook } from './ui/Devices';
import { Btn, BtnLink } from './ui/Btn';
import { ArrowRight, ArrowUpRight } from './ui/Icons';
import { tgLink } from '../lib/links';
import { goal } from '../lib/metrika';
import { typo } from '../lib/typo';

const shown = projects.filter((p) => p.enabled);

/** Окно с живым сайтом грузится, только когда его открывают */
const PreviewModal = lazy(() => import('./PreviewModal').then((m) => ({ default: m.PreviewModal })));

/** Сцена с ноутбуком и телефоном. Курсор превращается в «Открыть», клик — живой сайт во встроенном окне. */
function Stage({ p, onOpen }: { p: Project; onOpen: () => void }) {
  const bubble = useRef<HTMLSpanElement>(null);
  const move = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    bubble.current!.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`;
  };
  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={move}
      onMouseMove={move}
      className="stage group relative block w-full pb-[6%] pr-[8%] text-left [@media(pointer:fine)]:cursor-none"
      aria-haspopup="dialog"
      aria-label={`Открыть сайт ${p.name} прямо здесь`}
    >
      <div className="stage-mac origin-bottom">
        <MacBook>
          <Feed name={p.feed!} alt={`Сайт ${p.name} на компьютере`} width={1200} sizes="(min-width: 1024px) 47vw, 71vw" />
        </MacBook>
      </div>
      <div className="stage-phone absolute bottom-0 right-0 w-[22%] drop-shadow-[0_30px_40px_rgb(0_0_0/0.22)]">
        <IPhone>
          <Feed name={p.feedMobile!} alt={`Сайт ${p.name} на телефоне`} shift="-74%" time="22s" delay="-6s" width={600} sizes="(min-width: 1024px) 13vw, 19vw" />
        </IPhone>
      </div>
      <span ref={bubble} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 hidden transition-[translate] duration-150 ease-out [@media(pointer:fine)]:block">
        <span className="label -ml-[52px] -mt-[52px] flex h-[104px] w-[104px] scale-0 items-center justify-center rounded-full bg-ink text-center !font-[600] !leading-snug text-white transition-[scale] duration-300 ease-[var(--ease-expo)] group-hover:scale-100">
          Открыть
          <br />
          сайт
        </span>
      </span>
    </button>
  );
}

function Case({ p, i }: { p: Project; i: number }) {
  const [open, setOpen] = useState(false);
  const show = () => {
    goal('demo_open', { project: p.name });
    if (p.previewUrl) setOpen(true);
    else window.open(p.url, '_blank', 'noopener');
  };
  const host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return (
    <article className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-10 border-t border-line-strong py-14 last:pb-0 md:py-20">
      <div className={`col-span-12 lg:col-span-8 ${i % 2 ? 'lg:order-2' : ''}`}>{p.feed && p.feedMobile && <Stage p={p} onOpen={show} />}</div>

      <div className={`col-span-12 lg:col-span-4 ${i % 2 ? 'lg:order-1' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`tag ${p.status === 'client' ? 'border-ink bg-ink text-white' : 'text-ink-2'}`}>{p.status === 'client' ? 'Реальный проект' : 'Демо-проект'}</span>
          <span className="tag text-ink-2">{[p.niche, p.city].filter(Boolean).join(' · ')}</span>
        </div>
        <h3 className="t-h3 mt-6">
          <Lines lines={[p.name]} />
        </h3>
        <p className="t-lead mt-5 max-w-[34ch] text-ink-2">{typo(p.summary)}</p>
        <ul className="mt-6 border-t border-line">
          {p.features.map((f) => (
            <li key={f} className="t-body flex items-center gap-3 border-b border-line py-3 font-[520]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          {p.previewUrl && (
            <Btn variant="dark" icon="right" onClick={show} haspopup>
              {p.status === 'client' ? 'Попробовать демо-копию' : 'Открыть сайт здесь'}
            </Btn>
          )}
          <BtnLink href={p.url} external variant="line" icon="out">{host}</BtnLink>
        </div>
        {p.bot && (
          <a href={tgLink(p.bot)} target="_blank" rel="noopener noreferrer" className="ulink t-sm mt-5 inline-flex min-h-[44px] items-center gap-2 text-ink-2 hover:text-ink">
            Написать демо-боту в Telegram
            <ArrowUpRight className="ico !h-4 !w-4" />
          </a>
        )}
        {open && p.previewUrl && (
          <ErrorBoundary
            fallback={
              <p role="alert" className="t-sm mt-4 text-ink-2">
                Окно не загрузилось.{' '}
                <a href={p.previewUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Откройте сайт в новой вкладке</a>.
              </p>
            }
          >
            <Suspense fallback={null}>
              <PreviewModal url={p.previewUrl} title={p.name} note={p.previewNote} onClose={() => setOpen(false)} />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>
    </article>
  );
}

/** ids — какие работы показать; если не все, внизу ссылка на остальные */
export function Works({ n, ids }: { n: string; ids?: readonly string[] }) {
  const list = ids ? shown.filter((p) => ids.includes(p.id)) : shown;
  return (
    <section id="works" aria-labelledby="works-title" className="sec">
      <div className="wrap">
        <div className="sec-head grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6">
          <div className="col-span-12 md:col-span-8">
            <Kicker n={n}>Работы</Kicker>
            <h2 id="works-title" className="t-h2 mt-6">
              <Lines lines={['Наши работы']} />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">
            {typo('Нажмите на экран, и сайт откроется прямо здесь. Можно записаться, посмотреть цены и переключиться на вид с телефона.')}
          </p>
        </div>
        {list.map((p, i) => (
          <Case key={p.id} p={p} i={i} />
        ))}
        {list.length < shown.length && (
          <p className="mt-12 border-t border-line pt-4">
            <a href="/#works" className="ulink inline-flex min-h-[44px] items-center gap-2 text-ink-2 hover:text-ink">
              Все работы
              <ArrowRight className="ico !h-4 !w-4" />
            </a>
          </p>
        )}
      </div>
    </section>
  );
}
