import still from '../../assets/wheel/wheel.webp';
import stillAvif from '../../assets/wheel/wheel.avif';

/**
 * Колесо первого экрана: снимок настоящего на вид диска, собранный нашим трассировщиком (scripts/wheel).
 * Рисует его wheelGl.ts: металл вращается, а свет и суппорт стоят на месте.
 * Без скриптов — та же картинка целиком; без WebGL её ставит fx.ts.
 */
export function Wheel({ className = '' }: { className?: string }) {
  return (
    <div className={`wheel relative ${className}`} aria-hidden="true">
      <div className="wheel-shadow" />
      <div data-wheel-hot className="wheel-hot" />
      <canvas className="wheel-gl" />
      <noscript>
        <picture>
          <source type="image/avif" srcSet={stillAvif} />
          <img className="wheel-still" src={still} alt="" width="880" height="880" />
        </picture>
      </noscript>
    </div>
  );
}
