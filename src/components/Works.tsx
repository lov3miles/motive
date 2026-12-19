import { useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { projects, type Project } from '@brand/projects';
import { Kicker, Lines } from './ui/Lines';
import { Feed, IPhone, MacBook } from './ui/Devices';
import { Btn, BtnLink } from './ui/Btn';
import { ArrowUpRight } from './ui/Icons';
import { PreviewModal } from './PreviewModal';
import { tgLink } from '../lib/links';
import { typo } from '../lib/typo';

const list = projects.filter((p) => p.enabled);

/** Сцена с ноутбуком и телефоном. Курсор превращается в «Открыть», клик — живой сайт во встроенном окне. */
function Stage({ p, onOpen }: { p: Project; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.86, 1]);
  const phoneY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['30%', '0%']);

  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const sx = useSpring(cx, { stiffness: 500, damping: 40 });
  const sy = useSpring(cy, { stiffness: 500, damping: 40 });
  const [hover, setHover] = useState(false);
  const move = (e: MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    cx.set(e.clientX - r.left);
    cy.set(e.clientY - r.top);
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      onMouseMove={move}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group relative block w-full cursor-none pb-[6%] pr-[8%] text-left [@media(pointer:coarse)]:cursor-pointer"
      aria-label={`Открыть сайт ${p.name} прямо здесь`}
    >
      <m.div style={{ scale }} className="origin-bottom">
        <MacBook>
          <Feed name={p.feed!} alt={`Сайт ${p.name} на компьютере`} />
        </MacBook>
      </m.div>
      <m.div style={{ y: phoneY }} className="absolute bottom-0 right-0 w-[22%] drop-shadow-[0_30px_40px_rgb(0_0_0/0.55)]">
        <IPhone>
          <Feed name={p.feedMobile!} alt={`Сайт ${p.name} на телефоне`} shift="-74%" time="22s" delay="-6s" />
        </IPhone>
      </m.div>

      <AnimatePresence>
        {hover && (
          <m.span
            className="label pointer-events-none absolute left-0 top-0 z-10 hidden h-[104px] w-[104px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-center !text-[12px] !font-[600] !leading-snug text-ink [@media(pointer:fine)]:flex"
            style={{ x: sx, y: sy }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
          >
            Открыть
            <br />
            сайт
          </m.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function Case({ p, i }: { p: Project; i: number }) {
  const [open, setOpen] = useState(false);
  const host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return (
    <article className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-10 border-t border-white/15 py-14 md:py-20">
      <div className={`col-span-12 lg:col-span-8 ${i % 2 ? 'lg:order-2' : ''}`}>
        {p.feed && <Stage p={p} onOpen={() => setOpen(true)} />}
      </div>

      <div className={`col-span-12 lg:col-span-4 ${i % 2 ? 'lg:order-1' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`tag ${p.status === 'client' ? '!border-accent text-accent' : 'text-white/70'}`}>
            {p.status === 'client' ? 'Реальный проект' : 'Демо-проект'}
          </span>
          <span className="tag text-white/70">{[p.niche, p.city].filter(Boolean).join(' · ')}</span>
        </div>
        <h3 className="t-h3 mt-6">
          <Lines lines={[p.name]} inView />
        </h3>
        <p className="t-lead mt-5 max-w-[34ch] text-white/75">{typo(p.summary)}</p>
        <ul className="mt-6 border-t border-white/15">
          {p.features.map((f) => (
            <li key={f} className="t-body flex items-center gap-3 border-b border-white/15 py-3 font-[520]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          {p.previewUrl && (
            <Btn variant="accent" icon="right" onClick={() => setOpen(true)}>
              {p.status === 'client' ? 'Попробовать демо-копию' : 'Открыть сайт здесь'}
            </Btn>
          )}
          <BtnLink href={p.url} external variant="line-light" icon="out">{host}</BtnLink>
        </div>
        {p.bot && (
          <a href={tgLink(p.bot)} target="_blank" rel="noopener" className="ulink t-sm mt-5 inline-flex min-h-[44px] items-center gap-2 text-white/70 hover:text-white">
            Написать демо-боту в Telegram
            <ArrowUpRight className="ico !h-4 !w-4" />
          </a>
        )}
      </div>

      <AnimatePresence>
        {open && p.previewUrl && <PreviewModal url={p.previewUrl} title={p.name} note={p.previewNote} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </article>
  );
}

export function Works() {
  return (
    <section id="works" data-theme="dark" aria-labelledby="works-title" className="bg-ink pt-24 text-white md:pt-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-14 md:pb-20">
          <div className="col-span-12">
            <Kicker n="01" dark>Работы</Kicker>
            <h2 id="works-title" className="t-h2 mt-6">
              <Lines lines={['Наши работы']} inView />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[32ch] text-white/65 md:col-span-4 md:col-start-9">
            {typo('Нажмите на экран, и сайт откроется прямо здесь. Можно записаться, посмотреть цены и переключиться на вид с телефона.')}
          </p>
        </div>
        {list.map((p, i) => (
          <Case key={p.id} p={p} i={i} />
        ))}
      </div>
    </section>
  );
}
