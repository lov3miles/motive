import { setMotionPaused, useMotionPaused } from '../lib/motion';
import { Pause, Play } from './ui/Icons';

/** Останавливает дым, колесо, бегущую строку и ленты сайтов. Не нужна, если анимация выключена в системе */
export function MotionToggle({ className = '' }: { className?: string }) {
  const paused = useMotionPaused();
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      aria-label={paused ? 'Включить анимацию' : 'Остановить анимацию'}
      title={paused ? 'Включить анимацию' : 'Остановить анимацию'}
      className={`grid h-11 w-11 place-items-center rounded-full border border-ink/25 bg-bg/85 text-ink transition-colors hover:border-ink motion-reduce:hidden ${className}`}
    >
      {paused ? <Play className="ico !h-4 !w-4" /> : <Pause className="ico !h-4 !w-4" />}
    </button>
  );
}
