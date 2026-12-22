import type { ReactNode } from 'react';
import { operator } from '@brand/legal';
import { site } from '@brand/site';
import { Shell } from '../components/Shell';
import { Lines } from '../components/ui/Lines';
import { typo } from '../lib/typo';

const H = ({ children }: { children: string }) => <h2 className="mt-12 text-[clamp(22px,2vw,28px)] font-[720] leading-[1.2] tracking-[-0.025em]">{children}</h2>;
const P = ({ children }: { children: ReactNode }) => <p className="t-body mt-4 text-ink-2">{typeof children === 'string' ? typo(children) : children}</p>;

/** Политика обработки персональных данных. Собирается, только когда заполнен brand/legal.ts */
export default function Privacy() {
  const who = [operator.form, operator.name].filter(Boolean).join(' ');
  const ids = [operator.inn && `ИНН ${operator.inn}`, operator.ogrn && `ОГРН ${operator.ogrn}`, operator.address].filter(Boolean).join(', ');
  return (
    <Shell kind="plain">
      <article className="wrap pb-24 pt-32">
        <div className="max-w-[720px]">
          <h1 className="t-h2">
            <Lines onLoad lines={['Персональные', <span className="dim">данные</span>]} />
          </h1>
          <P>{`Политика сайта ${site.url.replace('https://', '')}. Действует с ${operator.since}`}</P>
          <H>Кто отвечает за данные</H>
          <P>{`Оператор: ${who}, ${ids}.`}</P>
          <P>
            Почта для любых вопросов о данных: <a href={`mailto:${operator.email}`} className="underline underline-offset-4">{operator.email}</a>
          </P>
          <H>Заявка</H>
          <P>
            Телефон или ник, который вы вписали в форму, сайт никуда не отправляет и не хранит. Он подставляется в текст сообщения, и это сообщение вы сами отправляете нам в Telegram, WhatsApp или по почте. После отправки мы видим
            ваш контакт, имя в мессенджере и то, что вы написали.
          </P>
          <P>Используем это, только чтобы ответить и обсудить проект. Основание: ваше обращение к нам и подготовка договора по вашей просьбе. Переписку удаляем, когда она больше не нужна, или раньше по вашей просьбе.</P>
          <H>Статистика</H>
          <P>
            Если вы нажали «Да» в плашке про Метрику, работает Яндекс Метрика (ООО «ЯНДЕКС»). Она сохраняет cookie и собирает адрес страницы, источник перехода, IP-адрес, данные об устройстве и браузере, клики, прокрутку и запись действий на
            странице. То, что вы пишете в форме, из записи исключено.
          </P>
          <P>Это нужно, чтобы понимать, что на сайте неудобно. Основание: ваше согласие. Отозвать его можно в любой момент кнопкой «Статистика» внизу страницы. Без согласия Метрика не загружается.</P>
          <H>Что ещё сохраняется в браузере</H>
          <P>Ваш ответ про статистику и то, остановили ли вы анимацию. Эти отметки не покидают ваше устройство.</P>
          <P>Сайт размещён на GitHub Pages. Хостинг записывает технические данные запросов, например IP-адрес, чтобы сайт работал и был защищён.</P>
          <H>Ваши права</H>
          <P>Вы можете узнать, какие ваши данные у нас есть, исправить их, попросить удалить или отозвать согласие. Напишите на почту выше, ответим в течение 10 рабочих дней. Жалобу можно подать в Роскомнадзор.</P>
        </div>
      </article>
    </Shell>
  );
}
