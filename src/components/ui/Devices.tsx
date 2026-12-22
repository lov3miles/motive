import type { CSSProperties, ReactNode } from 'react';
import { asset } from '../../lib/links';
import { useOnScreen } from '../../hooks/useInView';

/** Рамки из devices.css рисуются в фиксированном размере. Под ширину места их подгоняет CSS (.fit), без скриптов */
function Fit({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <div className="fit" style={{ '--w': `${w}px`, aspectRatio: `${w} / ${h}` } as CSSProperties}>
      <div style={{ width: w, height: h }}>{children}</div>
    </div>
  );
}

/** Длинный скрин нашего сайта, медленно прокручивающийся внутри экрана. Играет, только пока виден. */
export function Feed({ name, alt, shift = '-72%', time = '26s', delay = '0s', width, sizes }: { name: string; alt: string; shift?: string; time?: string; delay?: string; width: number; sizes: string }) {
  // Две ширины: телефон с маленькой рамкой берёт половинную картинку
  const set = (ext: string) => `${asset(`shots/${name}-sm.${ext}`)} ${width / 2}w, ${asset(`shots/${name}.${ext}`)} ${width}w`;
  const [ref, on] = useOnScreen<HTMLDivElement>();
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-[#111]" data-play={on || undefined}>
      <picture>
        <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
        <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
        <img
          src={asset(`shots/${name}.jpg`)}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="feed block w-full"
          style={{ '--feed-shift': shift, '--feed-time': time, animationDelay: delay } as CSSProperties}
        />
      </picture>
    </div>
  );
}

const Parts = () => (
  <>
    <div className="device-stripe" />
    <div className="device-header" />
    <div className="device-sensors" />
    <div className="device-btns" />
    <div className="device-power" />
  </>
);

export function MacBook({ children }: { children: ReactNode }) {
  return (
    <Fit w={740} h={434}>
      <div className="device device-macbook-pro device-spacegray">
        <div className="device-frame">
          <div className="device-screen overflow-hidden">{children}</div>
        </div>
        <Parts />
      </div>
    </Fit>
  );
}

/** Рамка телефона в натуральном размере: 428×868, экран 390×830 */
export function PhoneShell({ children }: { children: ReactNode }) {
  return (
    <div className="device device-iphone-14-pro device-black">
      <div className="device-frame">
        <div className="device-screen overflow-hidden bg-white">{children}</div>
      </div>
      <Parts />
    </div>
  );
}

export function IPhone({ children }: { children: ReactNode }) {
  return (
    <Fit w={428} h={868}>
      <PhoneShell>{children}</PhoneShell>
    </Fit>
  );
}
