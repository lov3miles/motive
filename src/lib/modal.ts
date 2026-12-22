import { useEffect, useRef } from 'react';

/**
 * Окно на обычном <dialog>: фокус внутри, Esc и недоступный фон делает сам браузер.
 * Компонент рисуют, только когда окно открыто, а закрытие приходит в onClose у <dialog>.
 */
export function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    closeBtn.current?.focus();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);
  return { dialog, closeBtn, close: () => dialog.current?.close() };
}
