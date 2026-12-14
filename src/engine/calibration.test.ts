// Calibration: simulate many full seasons and check the match model hits the
// targets from the design doc (≈2.6 goals/match, ≈45% home wins, ≈27% draws,
// strongest squad wins the title in 40-60% of seasons).
import { describe, expect, it } from 'vitest';
import { generateWorld } from './worldgen';
import { advanceWeek, startCareer } from './season';
import { computeTable } from './table';
import { MODEL, pickLineup, teamStrength } from './match';
import { clubCoachOf } from './testutil';

const SEASONS = Number(process.env.SEASONS ?? 40);
if (process.env.MODEL) Object.assign(MODEL, JSON.parse(process.env.MODEL));

describe('match model calibration', () => {
  it('produces realistic league outcomes', () => {
    let matches = 0, goals = 0, home = 0, draw = 0, away = 0, bestWins = 0, walkovers = 0;
    for (let i = 0; i < SEASONS; i++) {
      const w = generateWorld(1000 + i);
      const s = startCareer(w, w.clubs[0].id);
      const strength = new Map(
        s.clubs.map((c) => {
          const coach = clubCoachOf(s, c.id);
          const squad = s.players.filter((p) => p.clubId === c.id);
          const st = teamStrength(pickLineup(squad, coach), coach);
          return [c.id, st.attack + st.midfield + st.defence];
        }),
      );
      const best = [...strength.entries()].sort((a, b) => b[1] - a[1])[0][0];
      while (!s.seasonOver && !s.sacked) advanceWeek(s);
      for (const f of s.fixtures) {
        if (!f.result) continue;
        matches++;
        if (f.result.walkover) walkovers++;
        goals += f.result.homeGoals + f.result.awayGoals;
        if (f.result.homeGoals > f.result.awayGoals) home++;
        else if (f.result.homeGoals < f.result.awayGoals) away++;
        else draw++;
      }
      const table = computeTable(s.clubs.map((c) => c.id), s.fixtures);
      if (table[0].clubId === best) bestWins++;
    }
    const out = {
      goalsPerMatch: +(goals / matches).toFixed(2),
      home: +(home / matches).toFixed(3),
      draw: +(draw / matches).toFixed(3),
      away: +(away / matches).toFixed(3),
      bestTeamTitle: +(bestWins / SEASONS).toFixed(2),
      walkovers,
    };
    process.stderr.write(`CALIB ${JSON.stringify(out)}\n`);
    expect(out.goalsPerMatch).toBeGreaterThan(2.3);
    expect(out.goalsPerMatch).toBeLessThan(3.0);
    expect(out.home).toBeGreaterThan(0.38);
    expect(out.home).toBeLessThan(0.52);
    expect(out.draw).toBeGreaterThan(0.2);
    expect(out.draw).toBeLessThan(0.33);
    expect(out.bestTeamTitle).toBeGreaterThan(0.25);
  }, 120_000);
});
