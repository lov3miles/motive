import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { Btn } from './ui/Btn';
import { on } from '../lib/bus';
import { goal } from '../lib/metrika';
import { typo } from '../lib/typo';

/** Сам пример грузится, только когда его открывают */
const LeadDemo = lazy(() => import('./LeadDemo').then((m) => ({ default: m.LeadDemo })));

/** Тонкая плашка «посмотреть, как приходит заявка». Пример открывается отдельным окном по желанию */
export function DemoPlaque(p: { cta?: string; interest?: string; from?: string }) {
  const [open, setOpen] = useState(false);
  const show = () => {
    goal('demo_open', { project: 'Пример заявки' });
    setOpen(true);
  };
  useEffect(() => on('demo:open', show), []);

  return (
    <div id="how" className="wrap mt-8 scroll-mt-6 md:mt-10">
      <div className="flex flex-col gap-4 rounded-[18px] border border-line-strong px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6">
        <p className="t-body text-ink-2">
          <span className="font-[650] text-ink">Как приходит заявка.</span>{' '}
          {typo('Запишитесь как клиент и посмотрите, что увидите вы.')}
        </p>
        <Btn variant="line" icon="right" onClick={show} haspopup className="shrink-0">Посмотреть пример</Btn>
      </div>
      {open && (
        <ErrorBoundary fallback={<p role="alert" className="t-sm mt-3 text-ink-2">Пример не загрузился. Обновите страницу и попробуйте ещё раз.</p>}>
          <Suspense fallback={null}>
            <LeadDemo {...p} onClose={() => setOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
