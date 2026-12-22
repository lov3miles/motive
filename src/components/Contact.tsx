import { useEffect, useRef, useState, type FormEvent } from 'react';
import { contacts, team } from '@brand/site';
import { leads } from '@brand/leads';
import { Kicker, Lines } from './ui/Lines';
import { Btn } from './ui/Btn';
import { ArrowUpRight, Copy, Mail, TelegramLogo, WhatsAppLogo } from './ui/Icons';
import { checkContact, contactError } from '../lib/contact';
import { leadLink, leadText, sendLeadApi, type Channel } from '../lib/lead';
import { mailLink, tgLink, waLink } from '../lib/links';
import { goal } from '../lib/metrika';
import { on } from '../lib/bus';
import { typo } from '../lib/typo';

type Result = { kind: 'opened'; channel: Channel } | { kind: 'copied' } | { kind: 'sent' } | { kind: 'error' } | null;

const where: Record<Channel, string> = { telegram: `чат с\u00a0@${contacts.telegram}`, whatsapp: 'WhatsApp', email: 'письмо' };
const small = 'ulink inline-flex min-h-[44px] items-center gap-2 text-white/80 hover:text-white';

/** Финал страницы: одно поле заявки, контакты и подвал в одном чёрном экране */
export function Contact({ n }: { n: string }) {
  const [contact, setContact] = useState('');
  const [interest, setInterest] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => on('lead:interest', ({ label }) => setInterest(label)), []);

  /** Проверяет поле. Ошибку показывает рядом и возвращает курсор в поле */
  const check = () => {
    const c = checkContact(contact);
    setResult(null);
    if (!c.ok) {
      setError(contactError[c.reason]);
      input.current?.focus();
      return null;
    }
    setError('');
    return { contact: c.value, interest: interest || undefined };
  };

  const send = async (channel: Channel) => {
    const lead = check();
    if (!lead) return;
    goal('lead_form', { channel: leads.mode === 'api' ? 'api' : channel, interest: interest || 'нет' });
    if (leads.mode === 'api') {
      setBusy(true);
      const ok = await sendLeadApi(lead);
      setBusy(false);
      setResult({ kind: ok ? 'sent' : 'error' });
      if (ok) setContact('');
      return;
    }
    // Открываем прямо в обработчике клика, иначе браузер заблокирует окно
    if (channel === 'email') location.href = leadLink(lead, channel);
    else window.open(leadLink(lead, channel), '_blank', 'noopener');
    setResult({ kind: 'opened', channel });
  };

  const copy = async () => {
    const lead = check();
    if (!lead) return;
    try {
      await navigator.clipboard.writeText(leadText(lead));
      setResult({ kind: 'copied' });
    } catch {
      setResult({ kind: 'error' });
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send('telegram');
  };

  const direct = [
    ...team.map((t) => ({ href: tgLink(t.telegram), label: `@${t.telegram}`, sub: `${t.name}, ${t.role.toLowerCase()}`, ext: true })),
    ...(contacts.whatsapp ? [{ href: waLink(), label: contacts.whatsappLabel, sub: 'WhatsApp, сообщения', ext: true }] : []),
    ...(contacts.email ? [{ href: mailLink('Проект для автосервиса'), label: contacts.email, sub: 'Почта', ext: false }] : []),
  ];
  const link = leads.mode === 'link';

  return (
    <section id="contact" data-theme="dark" aria-labelledby="contact-title" className="flex min-h-[100svh] flex-col bg-ink text-white md:portrait:min-h-0">
      <div className="wrap flex flex-1 flex-col justify-center py-24 md:py-28">
        <Kicker n={n} dark>Заявка</Kicker>
        <h2 id="contact-title" className="t-h2 mt-6 !text-[clamp(38px,5vw,96px)]">
          <Lines lines={['Обсудим', <>ваш&nbsp;сервис?</>]} />
        </h2>
        <p className="t-lead mt-6 max-w-[46ch] text-white/70">
          {typo(
            link
              ? 'Впишите телефон или ник и выберите, где удобнее: откроется готовое сообщение, останется его отправить. Расспросим о сервисе и предложим, с чего начать. Общаемся в переписке, работаем по всей России.'
              : 'Оставьте телефон или ник. Напишем, расспросим о сервисе и предложим, с чего начать. Общаемся в переписке, работаем по всей России.',
          )}
        </p>

        <form noValidate onSubmit={submit} aria-label="Заявка" className="mt-12 md:mt-16">
          <div aria-live="polite" id="lead-interest">
            {interest && (
              <p className="appear label mb-4 flex flex-wrap items-center gap-x-3 text-white/70">
                <span>Интересует: <span className="text-accent">{interest}</span></span>
                <button
                  type="button"
                  onClick={() => {
                    setInterest('');
                    input.current?.focus();
                  }}
                  className="label ulink inline-flex min-h-[44px] items-center text-white/70 hover:text-white"
                  aria-label="Убрать выбранное"
                >
                  Убрать <span aria-hidden="true">&nbsp;×</span>
                </button>
              </p>
            )}
          </div>
          <label htmlFor="lead-contact" className="label block text-white/70">Телефон или @ник в Telegram</label>
          <div
            data-error={error ? '' : undefined}
            className="mt-2 flex flex-col gap-5 md:flex-row md:items-end md:gap-8 md:border-b-2 md:border-white/40 md:pb-3 md:transition-colors md:focus-within:border-white md:data-error:border-[#ff8a5c]"
          >
            <input
              ref={input}
              id="lead-contact"
              name="contact"
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                setError('');
                setResult(null);
              }}
              placeholder="+7 900 000-00-00 или @ник"
              autoComplete="tel"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={80}
              aria-invalid={!!error}
              aria-describedby={error ? 'lead-err lead-hint' : 'lead-interest lead-hint'}
              // Вебвизор не записывает ни нажатия клавиш, ни содержимое поля
              className="ym-disable-keys ym-hide-content min-w-0 flex-1 rounded-none border-b-2 border-white/40 bg-transparent py-2 text-[clamp(22px,3.4vw,52px)] font-[650] leading-[1.15] tracking-[-0.02em] text-white transition-colors placeholder:text-white/45 focus:border-white focus-visible:!outline-none aria-invalid:border-[#ff8a5c] md:border-0"
            />
            <Btn type="submit" variant="accent" disabled={busy} className="w-full shrink-0 md:w-auto" icon={link ? <TelegramLogo className="ico !h-5 !w-5" /> : 'right'}>
              {link ? 'Написать в Telegram' : busy ? 'Отправляем…' : 'Отправить'}
            </Btn>
          </div>
          {error && <p id="lead-err" className="field-error mt-3" role="alert">{error}</p>}
          <div id="lead-hint" className="t-sm mt-3 flex flex-wrap items-center gap-x-6 text-white/65">
            {link ? (
              <>
                <span>{typo('Не открывается Telegram? Можно по-другому:')}</span>
                {contacts.email && (
                  <button type="button" onClick={() => send('email')} className={small}>
                    <Mail className="ico !h-4 !w-4" />
                    Письмом
                  </button>
                )}
                {contacts.whatsapp && (
                  <button type="button" onClick={() => send('whatsapp')} className={small}>
                    <WhatsAppLogo className="ico !h-4 !w-4" />
                    WhatsApp
                  </button>
                )}
                <button type="button" onClick={copy} className={small}>
                  <Copy className="ico !h-4 !w-4" />
                  Скопировать текст
                </button>
              </>
            ) : (
              <span>{typo('Контакт нужен только для ответа на заявку.')}</span>
            )}
          </div>
          {/* ym-hide-content: Вебвизор не записывает этот блок */}
          <div aria-live="polite" className="ym-hide-content">
            {result && (
              <div className="appear t-sm mt-5 max-w-[60ch] rounded-[12px] bg-white/[0.08] p-4 text-white/80">
                {result.kind === 'opened' && (
                  <>
                    <p className="font-[650] text-white">Открываем {where[result.channel]}. Заявка ещё не отправлена.</p>
                    <p className="mt-1">
                      {typo(
                        result.channel === 'email'
                          ? 'Отправьте письмо из своей почты. Если она не открылась, скопируйте текст и пришлите на'
                          : 'Нажмите «Отправить» в мессенджере. Если он не открылся, отправьте заявку письмом или скопируйте текст и пришлите на',
                      )}{' '}
                      <a href={mailLink('Проект для автосервиса')} className="underline underline-offset-4 hover:text-white">{contacts.email}</a>.
                    </p>
                  </>
                )}
                {result.kind === 'copied' && (
                  <p>
                    <span className="font-[650] text-white">Текст заявки скопирован.</span> Вставьте его в письмо на{' '}
                    <a href={mailLink('Проект для автосервиса')} className="underline underline-offset-4 hover:text-white">{contacts.email}</a> или в любой чат ниже.
                  </p>
                )}
                {result.kind === 'sent' && <p className="font-[650] text-white">Заявка у нас. Скоро напишем.</p>}
                {result.kind === 'error' && (
                  <p>
                    <span className="font-[650] text-white">Не получилось.</span> Напишите нам напрямую: контакты ниже.
                  </p>
                )}
              </div>
            )}
          </div>
        </form>

        <ul className="mt-16 grid gap-x-[var(--gutter)] sm:grid-cols-2 lg:grid-cols-4 md:mt-20">
          {direct.map((d) => (
            <li key={d.label}>
              <a href={d.href} {...(d.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group flex min-h-[64px] items-center justify-between gap-3 border-t border-white/15 py-3">
                <span className="min-w-0">
                  <span className="label block text-white/60">{d.sub}</span>
                  <span className="mt-1 block truncate text-[16px] font-[600] tracking-[-0.01em]">{d.label}</span>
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
