import { asset } from '../../lib/links';

/** Скрин нашего сайта: AVIF → WebP → JPEG */
export function Shot({ name, alt, className, eager = false, w, h }: { name: string; alt: string; className?: string; eager?: boolean; w: number; h: number }) {
  return (
    <picture>
      <source type="image/avif" srcSet={asset(`shots/${name}.avif`)} />
      <source type="image/webp" srcSet={asset(`shots/${name}.webp`)} />
      <img
        src={asset(`shots/${name}.jpg`)}
        alt={alt}
        width={w}
        height={h}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        className={className}
      />
    </picture>
  );
}
