// Market value and wage expectations (formulas from the design doc).
import { overall } from './ratings';
import type { Player } from './types';

export function marketValue(p: Player, seasonYear: number): number {
  const ovr = overall(p);
  let kAge = 1;
  if (p.age <= 21) kAge = Math.min(2, Math.max(1, 1 + (p.potential - ovr) / 30));
  else if (p.age <= 27) kAge = 1;
  else if (p.age <= 30) kAge = 0.7;
  else kAge = 0.4;
  const kContract = p.contract.endsSeason <= seasonYear ? 0.5 : 1;
  return roundMoney(40_000 * Math.pow(1.12, ovr - 40) * kAge * kContract);
}

/** Monthly wage a player's agent treats as the reference point. */
export function expectedWage(ovr: number): number {
  return roundMoney(3_000 * Math.pow(1.07, ovr - 40));
}

export function roundMoney(v: number): number {
  if (v >= 1_000_000) return Math.round(v / 50_000) * 50_000;
  if (v >= 100_000) return Math.round(v / 10_000) * 10_000;
  return Math.round(v / 1_000) * 1_000;
}

export function formatMoney(v: number): string {
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 1_000_000) return `${sign}${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1).replace('.', ',')} mln zł`;
  if (a >= 1_000) return `${sign}${Math.round(a / 1_000)} tys. zł`;
  return `${sign}${Math.round(a)} zł`;
}

export function wageBill(players: Player[], clubId: string): number {
  return players.filter((p) => p.clubId === clubId).reduce((s, p) => s + p.contract.wage, 0);
}
