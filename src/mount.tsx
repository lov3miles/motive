import { StrictMode, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './fonts.css';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { startMetrika, trackContactLinks } from './lib/metrika';
import { restoreMotion } from './lib/motion';

/**
 * Запуск страницы. В сборке разметка уже лежит в HTML (scripts/prerender.mjs), React её оживляет.
 * Если что-то сломается, на экране останется эта же готовая страница: текст, ссылки и контакты продолжат работать.
 */
export function mount(page: ReactNode) {
  const root = document.getElementById('root')!;
  const ready = root.firstElementChild ? root.innerHTML : '';
  const app = (
    <StrictMode>
      <ErrorBoundary fallback={<div dangerouslySetInnerHTML={{ __html: ready }} />}>{page}</ErrorBoundary>
    </StrictMode>
  );
  restoreMotion();
  if (ready) hydrateRoot(root, app);
  else createRoot(root).render(app);
  const smooth = () => setTimeout(() => (document.documentElement.dataset.smooth = ''), 100);
  if (document.readyState === 'complete') smooth();
  else window.addEventListener('load', smooth, { once: true });
  trackContactLinks();
  startMetrika();
}
