import { site } from '@brand/site';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-[0.08em] font-[800] uppercase tracking-[-0.045em] ${className}`}>
      {site.name}
      <span className="inline-block h-[0.24em] w-[0.24em] rounded-full bg-accent" aria-hidden="true" />
    </span>
  );
}
