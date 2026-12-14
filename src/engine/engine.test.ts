import { describe, expect, it } from 'vitest';
import { generateWorld } from './worldgen';
import { advanceWeek, hireCoach, startCareer } from './season';
import { isYouthEligible, pickLineup } from './match';
import { clubCoachOf } from './testutil';

describe('world generation', () => {
  const w = generateWorld(42);

  it('builds 16 clubs with 28 players each and 240 fixtures', () => {
    expect(w.clubs).toHaveLength(16);
    for (const c of w.clubs) expect(w.players.filter((p) => p.clubId === c.id)).toHaveLength(28);
    expect(w.fixtures).toHaveLength(240);
  });

  it('follows the starting squad template', () => {
    const squad = w.players.filter((p) => p.clubId === w.clubs[0].id);
    const count = (r: string) => squad.filter((p) => p.squadRole === r).length;
    expect(count('gwiazda')).toBeGreaterThanOrEqual(1);
    expect(count('gwiazda')).toBeLessThanOrEqual(2);
    expect(count('wychowanek')).toBeGreaterThanOrEqual(13);
    expect(count('weteran')).toBeGreaterThanOrEqual(3);
    expect(squad.filter((p) => p.position === 'GK').length).toBeGreaterThanOrEqual(3);
  });

  it('is deterministic for a seed', () => {
    expect(JSON.stringify(generateWorld(7))).toBe(JSON.stringify(generateWorld(7)));
  });

  it('keeps every club inside its wage limit', () => {
    for (const c of w.clubs) {
      const bill = w.players.filter((p) => p.clubId === c.id).reduce((s, p) => s + p.contract.wage, 0);
      expect(bill).toBeLessThanOrEqual(c.finances.wageLimit * 1.02);
    }
  });

  it('each club plays every other twice, once at home', () => {
    const a = w.clubs[0].id;
    const b = w.clubs[1].id;
    const games = w.fixtures.filter((f) => [f.homeId, f.awayId].includes(a) && [f.homeId, f.awayId].includes(b));
    expect(games).toHaveLength(2);
    expect(games[0].homeId).not.toBe(games[1].homeId);
  });
});

describe('youth rule', () => {
  it('always puts a Polish U21 player in the XI', () => {
    const w = generateWorld(3);
    for (const c of w.clubs) {
      const lineup = pickLineup(w.players.filter((p) => p.clubId === c.id), clubCoachOf(w, c.id));
      expect(lineup.forfeit).toBe(false);
      expect(lineup.xi.some((x) => isYouthEligible(x.player))).toBe(true);
    }
  });

  it('forfeits when no youth player is fit', () => {
    const w = generateWorld(3);
    const squad = w.players.filter((p) => p.clubId === w.clubs[0].id);
    for (const p of squad) if (isYouthEligible(p)) p.injuryWeeks = 3;
    expect(pickLineup(squad, clubCoachOf(w, w.clubs[0].id)).forfeit).toBe(true);
  });
});

describe('season loop', () => {
  it('plays a full season and produces reports for the user club', () => {
    const w = generateWorld(11);
    const s = startCareer(w, w.clubs[5].id);
    while (!s.seasonOver && !s.sacked) advanceWeek(s);
    const mine = s.fixtures.filter((f) => f.homeId === s.userClubId || f.awayId === s.userClubId);
    if (!s.sacked) {
      expect(mine.every((f) => f.result?.report?.headline)).toBe(true);
      expect(s.seasonSummary).toBeDefined();
    }
  });

  it('hiring a coach pays compensation and switches philosophy', () => {
    const w = generateWorld(5);
    const s = startCareer(w, w.clubs[0].id);
    const free = s.coaches.find((c) => c.clubId === null)!;
    const before = s.clubs[0].finances.balance;
    hireCoach(s, free.id);
    expect(s.clubs[0].coachId).toBe(free.id);
    expect(s.clubs[0].finances.balance).toBeLessThan(before);
  });
});
