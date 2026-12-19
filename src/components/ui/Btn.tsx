import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from './Icons';

type Common = { children: string; variant?: 'dark' | 'accent' | 'line' | 'line-light' | 'light'; icon?: 'right' | 'out' | ReactNode; className?: string };

function Inner({ children, icon }: { children: string; icon?: Common['icon'] }) {
  return (
    <>
      <span className="btn-roll">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      {icon === 'right' ? <ArrowRight /> : icon === 'out' ? <ArrowUpRight /> : icon}
    </>
  );
}

export function BtnLink({ href, external, ...p }: Common & { href: string; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`btn btn-${p.variant ?? 'dark'} ${p.className ?? ''}`}>
      <Inner icon={p.icon}>{p.children}</Inner>
    </a>
  );
}

export function Btn({ onClick, type = 'button', disabled, haspopup, ...p }: Common & { onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean; haspopup?: boolean }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} aria-haspopup={haspopup ? 'dialog' : undefined} className={`btn btn-${p.variant ?? 'dark'} ${p.className ?? ''}`}>
      <Inner icon={p.icon}>{p.children}</Inner>
    </button>
  );
}
