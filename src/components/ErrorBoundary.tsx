import { Component, type ReactNode } from 'react';

/** Ошибка внутри не роняет всю страницу: вместо сломанной части показываем запасной вариант */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
