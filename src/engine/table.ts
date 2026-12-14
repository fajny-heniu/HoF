import type { Fixture, TableRow } from './types';

export function computeTable(clubIds: string[], fixtures: Fixture[]): TableRow[] {
  const rows = new Map<string, TableRow>();
  for (const id of clubIds)
    rows.set(id, { clubId: id, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, form: [] });
  const played = fixtures.filter((f) => f.result).sort((a, b) => a.round - b.round);
  for (const f of played) {
    const r = f.result!;
    const h = rows.get(f.homeId)!;
    const a = rows.get(f.awayId)!;
    h.played++; a.played++;
    h.goalsFor += r.homeGoals; h.goalsAgainst += r.awayGoals;
    a.goalsFor += r.awayGoals; a.goalsAgainst += r.homeGoals;
    if (r.homeGoals > r.awayGoals) {
      h.won++; a.lost++; h.points += 3; h.form.push('W'); a.form.push('P');
    } else if (r.homeGoals < r.awayGoals) {
      a.won++; h.lost++; a.points += 3; a.form.push('W'); h.form.push('P');
    } else {
      h.drawn++; a.drawn++; h.points++; a.points++; h.form.push('R'); a.form.push('R');
    }
  }
  const list = [...rows.values()];
  for (const r of list) r.form = r.form.slice(-5);
  return list.sort(
    (x, y) =>
      y.points - x.points ||
      y.goalsFor - y.goalsAgainst - (x.goalsFor - x.goalsAgainst) ||
      y.goalsFor - x.goalsFor ||
      x.clubId.localeCompare(y.clubId),
  );
}

export function positionOf(table: TableRow[], clubId: string): number {
  return table.findIndex((r) => r.clubId === clubId) + 1;
}
