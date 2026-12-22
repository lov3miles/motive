import { StrictMode, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { pages } from '@brand/pages';
import { legalReady } from '@brand/legal';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import NotFound from './pages/NotFound';
import Privacy from './pages/Privacy';
import ServicePageView from './pages/ServicePage';

/** Файл в dist → страница. Обёртки те же, что в mount.tsx, иначе React не узнает готовую разметку */
export const routes: Record<string, ReactNode> = {
  'index.html': <App />,
  '404.html': <NotFound />,
  ...(legalReady ? { 'privacy/index.html': <Privacy /> } : {}),
  ...Object.fromEntries(pages.map((P) => [`${P.path}/index.html`, <ServicePageView P={P} />])),
};

export const render = (file: string) =>
  renderToString(
    <StrictMode>
      <ErrorBoundary fallback={null}>{routes[file]}</ErrorBoundary>
    </StrictMode>,
  );
