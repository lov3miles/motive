import { services } from '@brand/offer';
import { Kicker, Lines } from './ui/Lines';
import { Row } from './ui/Row';

/** Строки-услуги: каждая ведёт на свою страницу или к примеру ниже */
export function Services({ n }: { n: string }) {
  return (
    <section id="services" aria-labelledby="services-title" className="sec">
      <div className="wrap">
        <div className="sec-head">
          <Kicker n={n}>Что делаем</Kicker>
          <h2 id="services-title" className="t-h2 mt-6">
            <Lines lines={['Сайт, запись', <span className="dim">и&nbsp;продвижение</span>]} />
          </h2>
        </div>
        <ul className="border-t border-ink">
          {services.map((s, i) => (
            <Row key={s.id} i={i} title={s.title} line={s.line} href={s.href} more={s.more} />
          ))}
        </ul>
      </div>
    </section>
  );
}
