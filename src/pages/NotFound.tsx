import { nav } from '@brand/nav';
import { Shell } from '../components/Shell';
import { BtnLink } from '../components/ui/Btn';
import { Dot, Kicker, Lines } from '../components/ui/Lines';

export default function NotFound() {
  return (
    <Shell kind="plain">
      <section className="wrap flex min-h-[100svh] flex-col justify-center pb-20 pt-32">
        <Kicker n="404">Ошибка в адресе</Kicker>
        <h1 className="t-hero t-first mt-6">
          <Lines onLoad lines={['Такой', <>страницы нет<Dot /></>]} />
        </h1>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <BtnLink href="/" variant="dark" icon="right">На главную</BtnLink>
          <BtnLink href="/#contact" variant="line">Написать нам</BtnLink>
        </div>
        <ul className="mt-14 max-w-[560px] border-t border-line">
          {nav.map((p) => (
            <li key={p.path} className="border-b border-line">
              <a href={`/${p.path}/`} className="flex min-h-[56px] items-center text-ink-2 hover:text-ink">{p.crumb}</a>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
