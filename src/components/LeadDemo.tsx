import { useRef, useState } from 'react';
import { Btn, BtnLink } from './ui/Btn';
import { Close } from './ui/Icons';
import { toLead } from '../lib/bus';
import { useModal } from '../lib/modal';
import { typo } from '../lib/typo';

/** Условные данные примера. Вид заявки и подписи кнопок — как в нашем настоящем боте для цеха */
const services = ['Диагностика', 'Покраска бампера', 'Полировка кузова'] as const;
const slots = ['10:00', '12:30', '16:00'] as const;
const FIRST = 27;

type Request = { no: number; service: string; slot: string; ok: boolean };

function Chips({ legend, items, value, onPick }: { legend: string; items: readonly string[]; value: string; onPick: (v: string) => void }) {
  return (
    <div role="group" aria-label={legend}>
      <p className="label text-muted" aria-hidden="true">{legend}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((x) => (
          <button key={x} type="button" aria-pressed={x === value} onClick={() => onPick(x)} className="chip">
            {x}
          </button>
        ))}
      </div>
    </div>
  );
}

/** «Клиент записался — заявка у вас»: слева запись глазами клиента, справа то, что приходит владельцу в Telegram */
export function LeadDemo({ cta = 'Обсудить запись', interest = 'онлайн-запись', from = 'с сайта', onClose }: { cta?: string; interest?: string; from?: string; onClose: () => void }) {
  const { dialog, closeBtn, close } = useModal();
  const [service, setService] = useState<string>(services[1]);
  const [slot, setSlot] = useState<string>(slots[1]);
  const [r, setR] = useState<Request>({ no: FIRST, service: services[1], slot: slots[1], ok: false });
  const status = useRef<HTMLParagraphElement>(null);
  const chat = useRef<HTMLDivElement>(null);

  const book = () => {
    setR((p) => ({ no: p.no + 1, service, slot, ok: false }));
    // На телефоне чат ниже: показываем, что заявка пришла
    chat.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const confirm = () => {
    setR((p) => ({ ...p, ok: true }));
    // Нажатая кнопка исчезает: фокус переходит на новый статус, а не теряется
    status.current?.focus({ preventScroll: true });
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="how-title"
      onClose={onClose}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      className="preview open:grid open:place-items-center"
    >
      <div className="max-h-full w-full max-w-[1000px] overflow-y-auto overscroll-contain rounded-[18px] bg-bg p-5 text-ink sm:p-8">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 id="how-title" className="text-[clamp(22px,2.4vw,32px)] font-[760] leading-[1.12] tracking-[-0.03em]">
              Клиент записался, заявка у&nbsp;вас
            </h2>
            <p className="t-sm mt-2 text-muted">{typo('Данные условные, ничего не отправляется.')}</p>
          </div>
          <button ref={closeBtn} type="button" onClick={close} className="btn btn-dark !min-h-[44px] !w-[44px] shrink-0 !px-0" aria-label="Закрыть">
            <Close />
          </button>
        </div>

        <div className="mt-6 grid gap-x-10 gap-y-8 border-t border-line pt-6 md:grid-cols-2">
          <div className="flex flex-col">
            <h3 className="mono flex items-center gap-3">
              <span className="dot" aria-hidden="true" />
              Видит клиент
            </h3>
            <div className="mt-6 grid gap-5">
              <Chips legend="Услуга" items={services} value={service} onPick={setService} />
              <Chips legend="Завтра, свободное время" items={slots} value={slot} onPick={setSlot} />
            </div>
            <Btn variant="dark" icon="right" onClick={book} className="mt-6 w-full sm:w-fit">Записаться</Btn>
            <p aria-live="polite" className="mt-6 min-h-[3.1em]">
              <span key={`${r.no}${r.ok}`} className="appear t-body block max-w-[40ch] text-ink-2">
                {r.ok ? (
                  <>
                    <span className="font-[650] text-ink">✅ Запись №{r.no} подтверждена!</span>
                    <br />
                    Ждём вас завтра в&nbsp;{r.slot}.
                  </>
                ) : r.no === FIRST ? (
                  typo('Выберите услугу и время, нажмите «Записаться», и ваша заявка появится в чате владельца.')
                ) : (
                  <>
                    <span className="font-[650] text-ink">Заявка №{r.no} отправлена.</span>
                    <br />
                    {typo(`${r.service}, завтра в ${r.slot}. Ждёт подтверждения мастера.`)}
                  </>
                )}
              </span>
            </p>
          </div>

          <div ref={chat}>
            <h3 className="mono flex items-center gap-3">
              <span className="dot border-accent bg-accent" aria-hidden="true" />
              Приходит вам в Telegram
            </h3>
            <div data-ring="light" className="on-dark mt-6 rounded-[18px] bg-ink p-3 text-white sm:p-4">
              <div key={r.no} className="appear">
                <div className="rounded-[14px] rounded-bl-[4px] bg-white/[0.1] p-4 text-[15px] leading-[1.55]">
                  <p className="font-[650]">
                    Заявка №{r.no} <span className="font-[450] text-white/65">· {from}</span>
                  </p>
                  <p ref={status} tabIndex={-1} className="!outline-none">{r.ok ? '✅ Подтверждена' : '🆕 Новая, ждёт решения'}</p>
                  <p className="mt-2">👤 Алексей</p>
                  <p>📞 +7 ••• •••-••-17</p>
                  <p>🚗 Kia Rio</p>
                  <p>🔧 {r.service}</p>
                  <p className="mt-2">📅 Завтра, {r.slot}</p>
                </div>
                {r.ok ? (
                  <p className="t-sm mt-3 px-1 text-white/70">{typo('Дальше из чата можно перенести или отменить запись и отметить её выполненной.')}</p>
                ) : (
                  <button type="button" onClick={confirm} className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-white/[0.16] px-4 text-[15px] font-[600] transition-colors hover:bg-white/25">
                    ✅ Подтвердить
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="t-sm max-w-[46ch] text-muted">{typo('Заявки в Telegram входят в «Запись», сообщения клиенту от бота — в «Под ключ».')}</p>
          <BtnLink
            href="#contact"
            variant="line"
            icon="right"
            onClick={() => {
              close();
              toLead(interest)();
            }}
            className="shrink-0"
          >
            {cta}
          </BtnLink>
        </div>
      </div>
    </dialog>
  );
}
