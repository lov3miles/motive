import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { m } from "motion/react";
import { ArrowUpRight, Close, Monitor, Smartphone } from './ui/Icons';

type Mode = 'desktop' | 'mobile';

const DESKTOP = { w: 1440, h: 900 };
const MOBILE = { w: 390, h: 830 };
/** Рамка iPhone 14 Pro из devices.css: 428×868, экран 390×830 */
const PHONE = { w: 428, h: 868 };

/**
 * Живой просмотр сайта внутри портфолио.
 * Сайт грузится в iframe только при открытии окна. Компьютер — 1440 px, телефон — 390 px, масштаб под экран.
 */
export function PreviewModal({ url, title, note, onClose }: { url: string; title: string; note?: string; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>(() => (window.innerWidth < 900 ? 'mobile' : 'desktop'));
  const [loaded, setLoaded] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  // Блокируем прокрутку страницы, Esc закрывает, фокус остаётся внутри окна
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const root = document.getElementById('root');
    document.documentElement.style.overflow = 'hidden';
    // Страница под окном недоступна с клавиатуры, в том числе когда фокус выходит из iframe
    root?.setAttribute('inert', '');
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>('button, a[href], iframe');
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      document.documentElement.style.overflow = '';
      root?.removeAttribute('inert');
      prev?.focus();
    };
  }, [onClose]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const size = mode === 'desktop' ? DESKTOP : MOBILE;
  const outer = mode === 'mobile' ? PHONE : DESKTOP;
  const pad = mode === 'mobile' ? 24 : 0;
  const scale = box.w ? Math.min((box.w - pad) / outer.w, (box.h - pad) / outer.h, 1) : 0;

  const frame = (
    <iframe
      key={mode}
      src={url}
      title={`Сайт ${title}`}
      width={size.w}
      height={size.h}
      onLoad={() => setLoaded(true)}
      className="block border-0 bg-white"
      style={{ width: size.w, height: size.h }}
      loading="eager"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );

  return createPortal(
    <m.div
      className="fixed inset-0 z-[60] flex flex-col bg-[#0f0f0f]/80 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <m.div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={`Сайт ${title}`}
        className="m-2 flex flex-1 flex-col overflow-hidden rounded-[18px] bg-bg sm:m-4 lg:m-6"
        initial={{ opacity: 0, y: 24, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2.5 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-[680] tracking-[-0.02em]">{title}</div>
            {note && <div className="hidden truncate text-[13px] text-muted md:block">{note}</div>}
          </div>
          <div className="seg" role="group" aria-label="Вид">
            <button type="button" aria-pressed={mode === 'desktop'} onClick={() => { if (mode !== 'desktop') { setLoaded(false); setMode('desktop'); } }} className="inline-flex items-center gap-2">
              <Monitor className="ico !h-4 !w-4" />
              <span className="hidden sm:inline">Компьютер</span>
              <span className="sr-only sm:hidden">Компьютер</span>
            </button>
            <button type="button" aria-pressed={mode === 'mobile'} onClick={() => { if (mode !== 'mobile') { setLoaded(false); setMode('mobile'); } }} className="inline-flex items-center gap-2">
              <Smartphone className="ico !h-4 !w-4" />
              <span className="hidden sm:inline">Телефон</span>
              <span className="sr-only sm:hidden">Телефон</span>
            </button>
          </div>
          <a href={url} target="_blank" rel="noopener" className="btn btn-line !min-h-[42px] !px-3 sm:!px-4 !text-[14px]" aria-label="Открыть в новой вкладке">
            <span className="hidden sm:inline">В новой вкладке</span>
            <ArrowUpRight />
          </a>
          <button ref={closeBtn} type="button" onClick={onClose} className="btn btn-dark !min-h-[42px] !w-[42px] !px-0" aria-label="Закрыть">
            <Close />
          </button>
        </div>
        {note && <p className="border-b border-line px-3 py-2 text-[12.5px] leading-snug text-muted md:hidden">{note}</p>}

        <div ref={stage} className="relative flex-1 overflow-hidden bg-[#e7e7e4]">
          {!loaded && (
            <div role="status" className="absolute inset-0 grid place-items-center text-[14px] font-[600] text-ink-2">
              <span className="flex items-center gap-2.5">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-ink" aria-hidden="true" />
                Загружаем сайт…
              </span>
            </div>
          )}
          {scale > 0 && (
            <div
              className="absolute left-1/2 top-1/2"
              style={{ width: outer.w, height: outer.h, transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: 'center' }}
            >
              {mode === 'mobile' ? (
                <div className="device device-iphone-14-pro device-black">
                  <div className="device-frame">
                    <div className="device-screen overflow-hidden bg-white">{frame}</div>
                  </div>
                  <div className="device-stripe" />
                  <div className="device-header" />
                  <div className="device-sensors" />
                  <div className="device-btns" />
                  <div className="device-power" />
                </div>
              ) : (
                <div className="h-full overflow-hidden bg-white">{frame}</div>
              )}
            </div>
          )}
        </div>
      </m.div>
    </m.div>,
    document.body,
  );
}
