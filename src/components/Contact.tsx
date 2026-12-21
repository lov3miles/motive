import { goal } from '../lib/metrika';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { contacts, site, team } from '@brand/site';
import { leads } from '@brand/leads';
import { pages } from '@brand/pages';
import { Kicker, Lines } from './ui/Lines';
import { Btn } from './ui/Btn';
import { ArrowUpRight, TelegramLogo, WhatsAppLogo } from './ui/Icons';
import { leadLinks, leadText, sendLeadApi } from '../lib/lead';
import { mailLink, tgLink, waLink } from '../lib/links';
import { on } from '../lib/bus';
import { phoneDigits } from '../lib/phone';
import { typo } from '../lib/typo';

type Result = { kind: 'opened'; channel: 'telegram' | 'whatsapp'; copied: boolean } | { kind: 'sent' } | { kind: 'error' } | null;

const EASE = [0.16, 1, 0.3, 1] as const;

/** Телефон из 11 цифр или ник Telegram (5–32 символа: буквы, цифры, подчёркивание) */
const validContact = (v: string) => {
  const t = v.trim();
  if (/^@?[a-z][a-z0-9_]{4,31}$/i.test(t)) return true;
  return /^[\d\s()+-]+$/.test(t) && phoneDigits(t).length === 11;
};

/** Финал страницы: одна строка заявки, контакты и подвал в одном чёрном экране */
export function Contact({ n = '04' }: { n?: string } = {}) {
  const [contact, setContact] = useState('');
  const [interest, setInterest] = useState<string>('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => on('lead:interest', ({ label }) => setInterest(label)), []);

  const lead = { contact: contact.trim(), interest: interest || undefined };

  const submit = async (channel: 'telegram' | 'whatsapp', e?: FormEvent) => {
    e?.preventDefault();
    setResult(null);
    if (!validContact(contact)) {
      setError(contact.trim() ? 'Проверьте номер: нужно 11 цифр, например +7 900 123-45-67. Или ник в Telegram' : 'Оставьте телефон или @ник, чтобы мы могли ответить');
      input.current?.focus();
      return;
    }
    setError('');
    goal('lead_form', { channel: leads.mode === 'api' ? 'api' : channel, interest: interest || 'нет' });
    if (leads.mode === 'api') {
      setBusy(true);
      const ok = await sendLeadApi(lead);
      setBusy(false);
      setResult(ok ? { kind: 'sent' } : { kind: 'error' });
      if (ok) setContact('');
      return;
    }
    // Копируем текст, пока страница в фокусе: после открытия вкладки браузер запретит запись в буфер.
    // Окно открываем в том же обработчике клика, иначе браузер его заблокирует.
    const copy = navigator.clipboard?.writeText(leadText(lead));
    window.open(leadLinks(lead)[channel], '_blank', 'noopener');
    let copied = false;
    try {
      await copy;
      copied = !!copy;
    } catch {
      copied = false;
    }
    setResult({ kind: 'opened', channel, copied });
  };

  const direct = [
    ...team.map((t) => ({ href: tgLink(t.telegram), label: `@${t.telegram}`, sub: `${t.name}, ${t.role.toLowerCase()}`, ext: true })),
    ...(contacts.whatsapp ? [{ href: waLink(), label: contacts.whatsappLabel, sub: 'WhatsApp', ext: true }] : []),
    ...(contacts.email ? [{ href: mailLink('Проект для автосервиса'), label: contacts.email, sub: 'Почта', ext: false }] : []),
  ];

  return (
    <section id="contact" data-theme="dark" aria-labelledby="contact-title" className="flex min-h-[100svh] flex-col bg-ink text-white">
      <div className="wrap flex flex-1 flex-col justify-center py-24 md:py-28">
        <Kicker n={n} dark>Заявка</Kicker>
        <h2 id="contact-title" className="t-h2 mt-6 max-w-[14ch]">
          <Lines lines={['Обсудим', <>ваш&nbsp;сервис?</>]} inView />
        </h2>
        <p className="t-lead mt-6 max-w-[40ch] text-white/70">
          {typo('Оставьте телефон или ник в Telegram. Напишем, расспросим о сервисе и предложим, с чего начать.')}
        </p>

        <form noValidate onSubmit={(e) => submit('telegram', e)} aria-label="Заявка" className="mt-12 md:mt-16">
          <AnimatePresence initial={false}>
            {interest && (
              <m.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="label mb-4 flex items-center gap-3 text-white/70"
                aria-live="polite"
              >
                Интересует: <span className="text-accent">{interest}</span>
                <button type="button" onClick={() => setInterest('')} className="ulink inline-flex min-h-[44px] items-center text-white/70 hover:text-white" aria-label="Убрать выбранный интерес">
                  убрать <span aria-hidden="true">&nbsp;×</span>
                </button>
              </m.p>
            )}
          </AnimatePresence>
          <label htmlFor="lead-contact" className="label block text-white/70">Телефон или @ник в Telegram</label>
          <div className="mt-2 flex flex-col gap-5 md:flex-row md:items-end md:gap-8 md:border-b md:border-white/40 md:pb-3 md:transition-colors md:focus-within:border-white">
            <input
              ref={input}
              id="lead-contact"
              value={contact}
              onChange={(e) => { setContact(e.target.value); setError(''); setResult(null); }}
              placeholder="+7 900 000-00-00 или @ник"
              autoComplete="tel"
              inputMode="text"
              aria-invalid={!!error}
              aria-describedby={error ? 'lead-err lead-hint' : 'lead-hint'}
              className="min-w-0 flex-1 border-b border-white/40 bg-transparent py-2 text-[clamp(26px,3.6vw,56px)] transition-colors focus:border-white md:border-0 font-[650] leading-[1.15] tracking-[-0.03em] text-white outline-none placeholder:text-white/35"
            />
            <Btn type="submit" variant="accent" disabled={busy} className="w-full shrink-0 md:w-auto" icon={<TelegramLogo className="ico !h-5 !w-5" />}>
              {leads.mode === 'api' ? (busy ? 'Отправляем…' : 'Отправить') : 'Обсудить в Telegram'}
            </Btn>
          </div>
          {error && <p id="lead-err" className="field-error mt-3" role="alert">{error}</p>}
          <div id="lead-hint" className="t-sm mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-white/65">
            <span>{leads.mode === 'link' ? typo('Откроется чат с готовым текстом, останется нажать «Отправить».') : typo('Номер увидим только мы.')}</span>
            {leads.mode === 'link' && contacts.whatsapp && (
              <button type="button" onClick={() => submit('whatsapp')} className="ulink inline-flex min-h-[44px] items-center gap-2 text-white/80 hover:text-white">
                <WhatsAppLogo className="ico !h-4 !w-4" />
                или через WhatsApp
              </button>
            )}
          </div>
          <div aria-live="polite">
            {result?.kind === 'opened' && (
              <div className="t-sm mt-5 max-w-[60ch] rounded-[12px] bg-white/[0.06] p-4 text-white/75">
                <p className="font-[650] text-white">Открыли чат {result.channel === 'telegram' ? `с @${contacts.telegram}` : 'в WhatsApp'}. Заявка ещё не отправлена.</p>
                <p className="mt-1">{typo('Нажмите «Отправить» в мессенджере.')} {result.copied ? typo('Если текст не подставился, он уже скопирован: вставьте его в чат.') : ''}</p>
                <a href={leadLinks(lead)[result.channel]} target="_blank" rel="noopener noreferrer" className="ulink mt-1 inline-flex min-h-[44px] items-center gap-2 font-[600] text-white">
                  Чат не открылся? Открыть ещё раз
                  <ArrowUpRight className="ico !h-4 !w-4" />
                </a>
              </div>
            )}
            {result?.kind === 'sent' && <p className="t-sm mt-5 font-[600]">Заявка у нас. Скоро напишем.</p>}
            {result?.kind === 'error' && (
              <p className="t-sm mt-5">
                Не получилось отправить.{' '}
                <a href={leadLinks(lead).telegram} target="_blank" rel="noopener noreferrer" className="ulink font-[600]">Написать в Telegram</a>
              </p>
            )}
          </div>
        </form>

        <ul className="mt-16 grid gap-x-[var(--gutter)] sm:grid-cols-2 lg:grid-cols-4 md:mt-24">
          {direct.map((d) => (
            <li key={d.label}>
              <a href={d.href} {...(d.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group flex min-h-[64px] items-center justify-between gap-3 border-t border-white/15 py-3">
                <span className="min-w-0">
                  <span className="label block text-white/60">{d.sub}</span>
                  <span className="mt-1 block truncate text-[16px] font-[600] tracking-[-0.015em]">{d.label}</span>
                </span>
                <ArrowUpRight className="ico shrink-0 text-white/60 transition-[transform,color] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Подвал: одна строка под заявкой, в том же чёрном экране */
export function Footer() {
  return (
    <footer data-theme="dark" className="bg-ink text-white">
      <div className="wrap label flex flex-wrap items-center justify-between gap-x-4 border-t border-white/15 py-5 text-white/60">
        <span>© {site.year} {site.name}</span>
        {/* Отдельные страницы услуг. Текущую не показываем. */}
        <nav aria-label="Услуги" className="order-first flex w-full flex-wrap items-center gap-x-6 border-b border-white/15 pb-3 md:order-none md:w-auto md:border-0 md:pb-0">
          {pages.filter((pg) => typeof location === 'undefined' || !location.pathname.startsWith(`/${pg.path}/`)).map((pg) => (
            <a key={pg.path} href={`/${pg.path}/`} className="ulink inline-flex min-h-[44px] items-center hover:text-white">
              {pg.crumb}
            </a>
          ))}
        </nav>
        <a href="#top" className="ulink inline-flex min-h-[44px] items-center hover:text-white">
          Наверх <span aria-hidden="true">&nbsp;↑</span>
        </a>
      </div>
    </footer>
  );
}
