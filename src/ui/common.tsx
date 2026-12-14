import { useState, type ReactNode } from 'react';
import type { Club } from '../engine/types';

export function Stars({ value, max = 5 }: { value: number; max?: number }) {
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  return (
    <span className="tracking-tight text-amber-400" aria-label={`${value} na ${max}`}>
      {'★'.repeat(full)}
      {half ? '⯪' : ''}
      <span className="text-slate-700">{'★'.repeat(max - full - (half ? 1 : 0))}</span>
    </span>
  );
}

export function Meter({ label, value, hint }: { label: string; value: number; hint?: string }) {
  const color = value >= 60 ? 'bg-emerald-500' : value >= 35 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="flex-1 min-w-0">
      <div className="flex justify-between text-xs text-slate-400">
        <span className="truncate">{label}</span>
        <span className="tabular-nums text-slate-200">{Math.round(value)}</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-800">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}

export function ClubBadge({ club, size = 28 }: { club: Club; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <path d="M16 2 29 7v9c0 7-5.5 12-13 14C8.5 28 3 23 3 16V7z" fill={club.colors[0]} stroke={club.colors[1]} strokeWidth="2" />
      <path d="M16 6v20" stroke={club.colors[1]} strokeWidth="3" />
    </svg>
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const cls = `rounded-2xl bg-slate-900 border border-slate-800 p-4 ${onClick ? 'active:bg-slate-800 cursor-pointer' : ''} ${className}`;
  return onClick ? (
    <button type="button" className={`${cls} block w-full text-left`} onClick={onClick}>
      {children}
    </button>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-5 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">{children}</h2>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950">
      <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
        <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-lg text-slate-300 active:bg-slate-800" aria-label="Wróć">
          ←
        </button>
        <h1 className="truncate text-base font-semibold">{title}</h1>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-10 pt-3">
        <div className="mx-auto max-w-2xl">{children}</div>
      </div>
    </div>
  );
}

export function Pill({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'green' | 'amber' | 'red' | 'blue' }) {
  const tones = {
    slate: 'bg-slate-800 text-slate-300',
    green: 'bg-emerald-950 text-emerald-300',
    amber: 'bg-amber-950 text-amber-300',
    red: 'bg-rose-950 text-rose-300',
    blue: 'bg-sky-950 text-sky-300',
  };
  return <span className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function fitTone(fit: number): 'green' | 'amber' | 'red' | 'slate' {
  return fit >= 60 ? 'green' : fit >= 45 ? 'slate' : fit >= 30 ? 'amber' : 'red';
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const v = {
    primary: 'bg-emerald-600 text-white active:bg-emerald-700',
    secondary: 'bg-slate-800 text-slate-100 active:bg-slate-700',
    danger: 'bg-rose-700 text-white active:bg-rose-800',
  }[variant];
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`rounded-xl px-4 py-3 font-semibold disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  );
}

/** Two-step button: browsers inside the artifact viewer block confirm(). */
export function ConfirmButton({ children, question, onConfirm, variant = 'secondary', className = '' }: {
  children: ReactNode;
  question: string;
  onConfirm: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button variant={variant} className={className} onClick={() => setAsking(true)}>
        {children}
      </Button>
    );
  return (
    <div className={`rounded-xl border border-slate-700 p-2 text-sm ${className}`}>
      <div className="px-1 pb-2 text-slate-300">{question}</div>
      <div className="flex gap-2">
        <Button variant="danger" className="flex-1 !py-2 text-sm" onClick={() => { setAsking(false); onConfirm(); }}>
          Tak
        </Button>
        <Button variant="secondary" className="flex-1 !py-2 text-sm" onClick={() => setAsking(false)}>
          Nie
        </Button>
      </div>
    </div>
  );
}
