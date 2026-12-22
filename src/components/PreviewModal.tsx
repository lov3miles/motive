import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Close, Monitor, Smartphone } from './ui/Icons';
import { PhoneShell } from './ui/Devices';
import { typo } from '../lib/typo';

type Mode = 'desktop' | 'mobile';

/** size — ширина и высота самого сайта, outer — вместе с рамкой телефона из devices.css */
const VIEW = {
  desktop: { w: 1440, h: 900, outer: { w: 1440, h: 900 }, pad: 0 },
  mobile: { w: 390, h: 830, outer: { w: 428, h: 868 }, pad: 24 },
} as const;

/**
 * Живой просмотр сайта внутри портфолио: обычный <dialog>, поэтому фокус, Esc и недоступный фон делает сам браузер.
 * Сайт грузится в iframe только при открытии окна. Компьютер — 1440 px, телефон — 390 px, масштаб под экран.
 */
export function PreviewModal({ url, title, note, onClose }: { url: string; title: string; note?: string; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>(() => (window.innerWidth < 900 ? 'mobile' : 'desktop'));
  const [loaded, setLoaded] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    closeBtn.current?.focus();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const v = VIEW[mode];
  const scale = box.w ? Math.min((box.w - v.pad) / v.outer.w, (box.h - v.pad) / v.outer.h, 1) : 0;
  const pick = (next: Mode) => () => {
    if (next === mode) return;
    setLoaded(false);
    setMode(next);
  };
  const close = () => dialog.current?.close();

  const frame = (
    <iframe
      key={mode}
      src={url}
      title={`Сайт ${title}`}
      width={v.w}
      height={v.h}
      onLoad={() => setLoaded(true)}
      className="block border-0 bg-white"
      style={{ width: v.w, height: v.h }}
      // Встроенный сайт не может увести эту страницу на другой адрес
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );

  return (
    <dialog
      ref={dialog}
      aria-label={`Сайт ${title}`}
      onClose={onClose}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      className="preview"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[18px] bg-bg text-ink">
        <div className="flex items-center gap-x-3 border-b border-line px-3 py-2.5 sm:gap-x-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-[680] tracking-[-0.02em]">{title}</p>
            {note && <p className="hidden text-[13px] leading-snug text-muted lg:block">{typo(note)}</p>}
          </div>
          <div className="seg" role="group" aria-label="Вид">
            {(
              [
                ['desktop', 'Компьютер', Monitor],
                ['mobile', 'Телефон', Smartphone],
              ] as const
            ).map(([m, label, Icon]) => (
              <button key={m} type="button" aria-label={label} aria-pressed={mode === m} onClick={pick(m)} className="inline-flex items-center gap-2">
                <Icon className="ico !h-4 !w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-line !min-h-[44px] !px-3 !text-[14px] sm:!px-4" aria-label="Открыть в новой вкладке">
            <span className="hidden sm:inline">В новой вкладке</span>
            <ArrowUpRight />
          </a>
          <button ref={closeBtn} type="button" onClick={close} className="btn btn-dark !min-h-[44px] !w-[44px] !px-0" aria-label="Закрыть">
            <Close />
          </button>
        </div>
        {note && <p className="border-b border-line px-3 py-2 text-[13px] leading-snug text-muted sm:px-5 lg:hidden [@media(max-height:480px)]:hidden">{typo(note)}</p>}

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
            <div className="absolute left-1/2 top-1/2" style={{ width: v.outer.w, height: v.outer.h, transform: `translate(-50%, -50%) scale(${scale})` }}>
              {mode === 'mobile' ? <PhoneShell>{frame}</PhoneShell> : <div className="h-full overflow-hidden bg-white">{frame}</div>}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
