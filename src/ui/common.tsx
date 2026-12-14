import { useState, type ReactNode } from 'react';
import type { Club } from '../engine/types';
import { useStore } from '../store';

export function Stars({ value, max = 5 }: { value: number; max?: number }) {
  // Drawn as two layered rows of full stars, so half stars work in every font.
  const pct = (Math.max(0, Math.min(max, value)) / max) * 100;
  return (
    <span className="relative inline-block whitespace-nowrap leading-none tracking-tight" aria-label={`${value} na ${max}`}>
      <span className="text-brassdk opacity-25">{'★'.repeat(max)}</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-brassdk" style={{ width: `${pct}%` }} aria-hidden>
        {'★'.repeat(max)}
      </span>
    </span>
  );
}

/** The main weekly action. Always in the top right corner, on the desk and on every sheet. */
export function EndWeekButton() {
  const { game, busy, advance } = useStore();
  if (!game) return null;
  const done = game.seasonOver || game.sacked;
  return (
    <button
      type="button"
      disabled={busy || done}
      onClick={advance}
      className="min-h-11 shrink-0 whitespace-nowrap rounded bg-brass px-5 font-semibold text-felt active:brightness-95 disabled:opacity-40"
    >
      {done ? (game.sacked ? 'Koniec kariery' : 'Koniec sezonu') : busy ? 'Symulacja…' : 'Zakończ tydzień →'}
    </button>
  );
}

/** Thin brass bar used for trust and mood. `dark` = on the green desk, otherwise on paper. */
export function Meter({ label, value, dark = false }: { label: string; value: number; dark?: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  const fill = v >= 35 ? (dark ? 'bg-brass' : 'bg-green') : 'bg-red';
  return (
    <div className="min-w-0 flex-1">
      <div className={`lbl ${dark ? 'text-sage' : 'text-muted'}`}>{label}</div>
      <div className="mt-1.5 flex items-center gap-2">
        <div className={`h-2 flex-1 rounded ${dark ? 'bg-[#33463D]' : 'bg-rule'}`}>
          <div className={`h-2 rounded ${fill}`} style={{ width: `${Math.max(3, v)}%` }} />
        </div>
        <span className="font-mono text-sm tabular-nums">{Math.round(v)}%</span>
      </div>
    </div>
  );
}

/** Club crest drawn from its two colours. */
export function ClubBadge({ club, size = 28 }: { club: Club; size?: number }) {
  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 48 52" aria-hidden className="shrink-0">
      <path d="M4 2h40v22c0 14-9 22-20 26C13 46 4 38 4 24z" fill={club.colors[0]} stroke="#D2B074" strokeWidth="2" />
      <path d="M4 2h20v48C13 46 4 38 4 24z" fill={club.colors[1]} opacity=".85" />
      <path d="M14 24l10-8 10 8-10 4z" fill="#D2B074" />
    </svg>
  );
}

/** A paper document lying on the desk. */
export function Paper({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const cls = `paper p-4 sm:p-5 ${onClick ? 'cursor-pointer active:brightness-95' : ''} ${className}`;
  return onClick ? (
    <button type="button" className={`${cls} block w-full text-left`} onClick={onClick}>
      {children}
    </button>
  ) : (
    <section className={cls}>{children}</section>
  );
}

export function PaperTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h2 className="m-0 font-serif text-lg font-bold sm:text-xl">{children}</h2>
      {aside && <span className="lbl text-muted">{aside}</span>}
    </div>
  );
}

/** Small uppercase label on the green desk. */
export function DeskLabel({ children }: { children: ReactNode }) {
  return <h2 className="lbl mb-2 mt-5 text-brass">{children}</h2>;
}

/** Full-height panel that slides over the main area (keeps the side rail visible). */
export function Sheet({ title, onClose, children, back = 'Wróć' }: { title: string; onClose: () => void; children: ReactNode; back?: string }) {
  return (
    <div className="fixed inset-y-0 right-0 left-[72px] z-40 overflow-y-auto bg-felt lg:left-[232px]">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-felt/95 px-4 py-2 backdrop-blur sm:px-6">
        <button type="button" onClick={onClose} className="rounded px-2 py-2 text-sm font-semibold text-brass active:bg-railhi" aria-label={back}>
          ← {back}
        </button>
        <h1 className="m-0 min-w-0 flex-1 truncate font-serif text-lg font-medium text-paper">{title}</h1>
        <EndWeekButton />
      </div>
      <div className="mx-auto max-w-[1400px] px-4 pb-12 pt-4 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}

export function Tag({ children, tone = 'grey' }: { children: ReactNode; tone?: 'grey' | 'green' | 'brass' | 'red' | 'navy' }) {
  const tones = {
    grey: 'bg-[#33463D] text-white',
    green: 'bg-green text-white',
    brass: 'bg-brassdk text-white',
    red: 'bg-red text-white',
    navy: 'bg-[#2B3B6B] text-white',
  };
  return <span className={`lbl inline-block rounded-sm px-1.5 py-1 !text-[10px] ${tones[tone]}`}>{children}</span>;
}

export function fitTone(fit: number): 'green' | 'grey' | 'brass' | 'red' {
  return fit >= 60 ? 'green' : fit >= 45 ? 'grey' : fit >= 30 ? 'brass' : 'red';
}

export function Button({
  children,
  onClick,
  variant = 'brass',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'brass' | 'ghost' | 'paper' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const v = {
    brass: 'bg-brass text-felt active:brightness-95',
    ghost: 'border border-brass/60 text-brass active:bg-railhi',
    paper: 'border border-rule bg-paper2 text-ink active:bg-rule',
    danger: 'bg-red text-white active:brightness-95',
  }[variant];
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`min-h-11 rounded px-4 py-2.5 font-semibold disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  );
}

/** Two-step button: confirm() is blocked in some viewers. */
export function ConfirmButton({
  children,
  question,
  onConfirm,
  variant = 'paper',
  className = '',
}: {
  children: ReactNode;
  question: string;
  onConfirm: () => void;
  variant?: 'brass' | 'ghost' | 'paper' | 'danger';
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
    <div className={`rounded border border-rule bg-paper2 p-2 text-sm text-ink ${className}`}>
      <div className="px-1 pb-2">{question}</div>
      <div className="flex gap-2">
        <Button
          variant="danger"
          className="flex-1 text-sm"
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          Tak
        </Button>
        <Button variant="paper" className="flex-1 text-sm" onClick={() => setAsking(false)}>
          Nie
        </Button>
      </div>
    </div>
  );
}

export const num = (v: number, digits = 1) => v.toFixed(digits).replace('.', ',');
