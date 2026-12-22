import { useRef, useState } from 'react';
import { Kicker, Lines } from './ui/Lines';
import { Btn, BtnLink } from './ui/Btn';
import { toLead } from '../lib/bus';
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
export function LeadDemo({ n, cta = 'Обсудить запись', interest = 'онлайн-запись', from = 'с сайта' }: { n: string; cta?: string; interest?: string; from?: string }) {
  const [service, setService] = useState<string>(services[1]);
  const [slot, setSlot] = useState<string>(slots[1]);
  const [r, setR] = useState<Request>({ no: FIRST, service: services[1], slot: slots[1], ok: false });
  const status = useRef<HTMLParagraphElement>(null);

  const book = () => setR((p) => ({ no: p.no + 1, service, slot, ok: false }));
  const confirm = () => {
    setR((p) => ({ ...p, ok: true }));
    // Нажатая кнопка исчезает: фокус переходит на новый статус, а не теряется
    status.current?.focus({ preventScroll: true });
  };

  return (
    <section id="how" aria-labelledby="how-title" className="sec">
      <div className="wrap">
        <div className="sec-head grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6">
          <div className="col-span-12 md:col-span-8">
            <Kicker n={n}>На примере</Kicker>
            <h2 id="how-title" className="t-h2 mt-6">
              <Lines lines={['Клиент записался,', <span className="dim">заявка у&nbsp;вас</span>]} />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">{typo('Запишитесь как клиент и подтвердите запись как владелец. Данные условные, ничего не отправляется.')}</p>
        </div>

        <div className="grid grid-cols-12 gap-x-[var(--gutter)] gap-y-10 border-t border-ink pt-8">
          <div className="col-span-12 flex flex-col md:col-span-6 lg:col-span-5">
            <h3 className="mono flex items-center gap-3">
              <span className="dot" aria-hidden="true" />
              Видит клиент
            </h3>
            <div className="mt-8 grid gap-7">
              <Chips legend="Услуга" items={services} value={service} onPick={setService} />
              <Chips legend="Завтра, свободное время" items={slots} value={slot} onPick={setSlot} />
            </div>
            <Btn variant="dark" icon="right" onClick={book} className="mt-8 w-full sm:w-fit">Записаться</Btn>
            <div aria-live="polite" className="mt-8 min-h-[116px] border-t border-line pt-5">
              <p key={`${r.no}${r.ok}`} className="appear t-body max-w-[40ch] text-ink-2">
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
              </p>
            </div>
          </div>

          <div className="col-span-12 md:col-span-6 lg:col-start-7">
            <h3 className="mono flex items-center gap-3">
              <span className="dot border-accent bg-accent" aria-hidden="true" />
              Приходит вам в Telegram
            </h3>
            <div data-ring="light" className="on-dark mt-8 rounded-[20px] bg-ink p-4 text-white sm:p-6">
              <div key={r.no} className="appear">
                <div className="rounded-[14px] rounded-bl-[4px] bg-white/[0.1] p-4 text-[15px] leading-[1.6] sm:p-5 sm:text-[16px]">
                  <p className="font-[650]">
                    Заявка №{r.no} <span className="font-[450] text-white/65">· {from}</span>
                  </p>
                  <p ref={status} tabIndex={-1} className="!outline-none">{r.ok ? '✅ Подтверждена' : '🆕 Новая, ждёт решения'}</p>
                  <p className="mt-3">👤 Алексей</p>
                  <p>📞 +7 ••• •••-••-17</p>
                  <p>🚗 Kia Rio</p>
                  <p>🔧 {r.service}</p>
                  <p className="mt-3">📅 Завтра, {r.slot}</p>
                </div>
                {r.ok ? (
                  <p className="t-sm mt-3 px-1 text-white/70">{typo('Дальше из чата можно перенести или отменить запись и отметить её выполненной.')}</p>
                ) : (
                  <>
                    <button type="button" onClick={confirm} className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-white/[0.16] px-4 text-[15px] font-[600] transition-colors hover:bg-white/25">
                      ✅ Подтвердить
                    </button>
                    <p className="t-sm mt-3 px-1 text-white/70">{typo('В боте рядом есть «Отклонить», «Другое время» и «Связаться». В примере работает «Подтвердить».')}</p>
                  </>
                )}
              </div>
            </div>
            <div className="mt-6 flex flex-col items-start gap-5 sm:max-md:flex-row sm:max-md:items-center lg:flex-row lg:items-center">
              <BtnLink href="#contact" variant="line" icon="right" onClick={toLead(interest)} className="w-full sm:w-auto">{cta}</BtnLink>
              <p className="t-sm max-w-[34ch] text-muted">{typo('Заявки в Telegram входят в «Запись», сообщения клиенту от бота — в «Под ключ».')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
