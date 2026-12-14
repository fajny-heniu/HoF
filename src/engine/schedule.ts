// Season calendar: 52 weeks from early June, 30 league rounds.
import type { Rng } from './rng';
import type { Fixture } from './types';

/** Week (1-52) in which each round 1..30 is played. */
export const ROUND_WEEKS = [
  7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 24, 25, 26, 27, 28,
  36, 37, 39, 41, 42, 44, 45, 47, 48, 50,
];

export const SUMMER_DEADLINE_WEEK = 13;
export const WINTER_DEADLINE_WEEK = 38;
export const MID_SEASON_REVIEW_WEEK = 30;
export const LAST_WEEK = 52;

export function isTransferWindow(week: number): boolean {
  return week <= SUMMER_DEADLINE_WEEK || (week >= 31 && week <= WINTER_DEADLINE_WEEK);
}

const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

/** Calendar date of the Monday of a game week. Week 1 = first Monday of June. */
export function weekDate(seasonYear: number, week: number): Date {
  const june1 = new Date(Date.UTC(seasonYear, 5, 1));
  const offset = (8 - june1.getUTCDay()) % 7;
  return new Date(Date.UTC(seasonYear, 5, 1 + offset + (week - 1) * 7));
}

export function formatWeekDate(seasonYear: number, week: number): string {
  const d = weekDate(seasonYear, week);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function phaseName(week: number): string {
  if (week <= 4) return 'Przygotowania i okno transferowe';
  if (week <= 6) return 'Obóz przygotowawczy';
  if (week <= SUMMER_DEADLINE_WEEK) return 'Runda jesienna, okno otwarte';
  if (week <= 30) return 'Runda jesienna';
  if (week <= 35) return 'Przerwa zimowa, okno otwarte';
  if (week <= WINTER_DEADLINE_WEEK) return 'Runda wiosenna, okno otwarte';
  if (week <= 50) return 'Runda wiosenna';
  return 'Koniec sezonu';
}

/** Double round robin (circle method), second half mirrors the first. */
export function buildFixtures(rng: Rng, clubIds: string[], nextId: () => string): Fixture[] {
  const teams = rng.shuffle([...clubIds]);
  const n = teams.length;
  const rounds: [string, string][][] = [];
  const rot = teams.slice(1);
  for (let r = 0; r < n - 1; r++) {
    const round: [string, string][] = [];
    const line = [teams[0], ...rot];
    for (let i = 0; i < n / 2; i++) {
      const a = line[i];
      const b = line[n - 1 - i];
      round.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(round);
    rot.unshift(rot.pop()!);
  }
  const fixtures: Fixture[] = [];
  rounds.forEach((round, r) => {
    for (const [h, a] of round) fixtures.push({ id: nextId(), round: r + 1, week: ROUND_WEEKS[r], homeId: h, awayId: a });
  });
  rounds.forEach((round, r) => {
    const rr = r + n;
    for (const [h, a] of round) fixtures.push({ id: nextId(), round: rr, week: ROUND_WEEKS[rr - 1], homeId: a, awayId: h });
  });
  return fixtures;
}
