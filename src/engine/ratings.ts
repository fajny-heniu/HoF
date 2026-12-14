// Position profiles, overall rating, coach philosophies and player fit.
import type { AttrKey, Attributes, Coach, PhilosophyId, Player, Position } from './types';

export const OUTFIELD_ATTRS: AttrKey[] = [
  'passing', 'dribbling', 'finishing', 'defending', 'pace', 'stamina', 'strength', 'workRate', 'decisions', 'composure',
];

/** How much each attribute matters for each position (overall rating). */
export const POSITION_WEIGHTS: Record<Position, Partial<Record<AttrKey, number>>> = {
  GK: { goalkeeping: 6, decisions: 1, composure: 1, strength: 0.5 },
  CB: { defending: 4, strength: 2, decisions: 1.5, pace: 1, composure: 1, passing: 0.5 },
  FB: { defending: 2.5, pace: 2, stamina: 1.5, passing: 1, workRate: 1, dribbling: 0.5 },
  DM: { defending: 2.5, passing: 2, workRate: 1.5, decisions: 1.5, strength: 1, stamina: 1 },
  CM: { passing: 3, decisions: 2, stamina: 1, workRate: 1, dribbling: 1, composure: 0.5 },
  W: { dribbling: 3, pace: 2.5, passing: 1.5, finishing: 1, stamina: 0.5 },
  ST: { finishing: 4, composure: 1.5, pace: 1.5, strength: 1, dribbling: 1, decisions: 1 },
};

/** Overall rating 1-100 for a given position. */
export function overallAt(attrs: Attributes, pos: Position): number {
  const w = POSITION_WEIGHTS[pos];
  let sum = 0;
  let total = 0;
  for (const [k, weight] of Object.entries(w) as [AttrKey, number][]) {
    sum += attrs[k] * weight;
    total += weight;
  }
  return Math.round((sum / total) * 5);
}

export function overall(p: Player): number {
  return overallAt(p.attrs, p.position);
}

/** Rating when playing in a given slot: natural position 100%, secondary 92%, other 65%. */
export function slotRating(p: Player, pos: Position): number {
  if (p.position === pos) return overall(p);
  if (p.altPositions.includes(pos)) return Math.round(overallAt(p.attrs, pos) * 0.92);
  if (pos === 'GK' || p.position === 'GK') return 10;
  return Math.round(overallAt(p.attrs, pos) * 0.65);
}

/** Stars 0.5-5 from overall (40 -> 0.5, 85+ -> 5). */
export function stars(ovr: number): number {
  const s = Math.round(((ovr - 35) / 10) * 2) / 2;
  return Math.max(0.5, Math.min(5, s));
}

export interface Philosophy {
  id: PhilosophyId;
  name: string;
  formation: string;
  slots: Position[];
  keyAttrs: AttrKey[];
  description: string;
}

export const PHILOSOPHIES: Record<PhilosophyId, Philosophy> = {
  pressing: {
    id: 'pressing',
    name: 'Pressing',
    formation: '4-3-3',
    slots: ['GK', 'FB', 'CB', 'CB', 'FB', 'DM', 'CM', 'CM', 'W', 'W', 'ST'],
    keyAttrs: ['stamina', 'workRate', 'pace'],
    description: 'Młodzi biegacze, którzy odbierają piłkę wysoko.',
  },
  possession: {
    id: 'possession',
    name: 'Posiadanie',
    formation: '4-3-3',
    slots: ['GK', 'FB', 'CB', 'CB', 'FB', 'DM', 'CM', 'CM', 'W', 'W', 'ST'],
    keyAttrs: ['passing', 'decisions', 'composure'],
    description: 'Techniczni pomocnicy i obrońcy grający piłką.',
  },
  counter: {
    id: 'counter',
    name: 'Kontratak',
    formation: '4-4-2',
    slots: ['GK', 'FB', 'CB', 'CB', 'FB', 'CM', 'CM', 'W', 'W', 'ST', 'ST'],
    keyAttrs: ['pace', 'finishing', 'defending'],
    description: 'Szybcy napastnicy i solidny blok obronny.',
  },
  direct: {
    id: 'direct',
    name: 'Gra bezpośrednia',
    formation: '4-4-2',
    slots: ['GK', 'FB', 'CB', 'CB', 'FB', 'CM', 'CM', 'W', 'W', 'ST', 'ST'],
    keyAttrs: ['strength', 'finishing', 'defending'],
    description: 'Wysoki napastnik i silni obrońcy.',
  },
  wings: {
    id: 'wings',
    name: 'Skrzydła',
    formation: '4-2-3-1',
    slots: ['GK', 'FB', 'CB', 'CB', 'FB', 'DM', 'DM', 'CM', 'W', 'W', 'ST'],
    keyAttrs: ['dribbling', 'pace', 'passing'],
    description: 'Skrzydłowi i ofensywni boczni obrońcy.',
  },
  lowblock: {
    id: 'lowblock',
    name: 'Niski blok',
    formation: '5-3-2',
    slots: ['GK', 'FB', 'CB', 'CB', 'CB', 'FB', 'DM', 'CM', 'CM', 'ST', 'ST'],
    keyAttrs: ['defending', 'strength', 'workRate'],
    description: 'Doświadczeni obrońcy i zdyscyplinowani pomocnicy.',
  },
};

/**
 * Fit 0-100: how well a player's profile matches the coach's style, independent
 * of raw quality. 50 = neutral; each point the key attributes sit above the
 * player's own outfield average adds 7.
 */
export function fitFor(p: Player, philosophy: PhilosophyId): number {
  const phil = PHILOSOPHIES[philosophy];
  if (p.position === 'GK') {
    const gkStyle = philosophy === 'possession' ? p.attrs.composure : p.attrs.decisions;
    return clamp(Math.round(50 + 4 * (gkStyle - 10)), 0, 100);
  }
  const own = OUTFIELD_ATTRS.reduce((s, k) => s + p.attrs[k], 0) / OUTFIELD_ATTRS.length;
  const key = phil.keyAttrs.reduce((s, k) => s + p.attrs[k], 0) / phil.keyAttrs.length;
  return clamp(Math.round(50 + 7 * (key - own)), 0, 100);
}

export function fitMultiplier(teamFit: number): number {
  return 0.85 + 0.3 * (teamFit / 100);
}

export function tacticsMultiplier(coach: Coach | undefined): number {
  if (!coach) return 0.95;
  return 0.95 + 0.1 * ((coach.tactics - 1) / 19);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function fitLabel(fit: number): string {
  if (fit >= 75) return 'Idealny';
  if (fit >= 60) return 'Dobry';
  if (fit >= 45) return 'Przeciętny';
  if (fit >= 30) return 'Słaby';
  return 'Nie pasuje';
}
