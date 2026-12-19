import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from '../../lib/links';
import { useOnScreen } from '../../hooks/useInView';

/** Масштабирует устройство из devices.css (у него фиксированный размер) под ширину контейнера */
function Fit({ w, h, children, className = '' }: { w: number; h: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setS(e.contentRect.width / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={ref} className={`relative ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${s})`, visibility: s ? 'visible' : 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

/** Длинный скрин нашего сайта, медленно прокручивающийся внутри экрана. Играет, только пока виден. */
export function Feed({ name, alt, shift = '-72%', time = '26s', eager = false, delay = '0s', width, sizes }: { name: string; alt: string; shift?: string; time?: string; eager?: boolean; delay?: string; width: number; sizes: string }) {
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
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="feed block w-full"
          style={{ ['--feed-shift' as string]: shift, ['--feed-time' as string]: time, animationDelay: delay }}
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

export function MacBook({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Fit w={740} h={434} className={className}>
      <div className="device device-macbook-pro device-spacegray">
        <div className="device-frame">
          <div className="device-screen overflow-hidden">{children}</div>
        </div>
        <Parts />
      </div>
    </Fit>
  );
}

export function IPhone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Fit w={428} h={868} className={className}>
      <div className="device device-iphone-14-pro device-black">
        <div className="device-frame">
          <div className="device-screen overflow-hidden">{children}</div>
        </div>
        <Parts />
      </div>
    </Fit>
  );
}
