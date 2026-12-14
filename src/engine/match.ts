// Statistical match engine: pick XIs, compute line strengths, draw goals from a
// Poisson model, then generate the story (scorers, cards, subs, ratings, stats).
import { PHILOSOPHIES, fitFor, fitMultiplier, slotRating, tacticsMultiplier, clamp } from './ratings';
import type { Rng } from './rng';
import type { Coach, MatchEvent, MatchResult, Player, PlayerRating, Position, TeamMatchStats } from './types';

export interface LineupSlot {
  player: Player;
  slot: Position;
}

export interface Lineup {
  xi: LineupSlot[];
  bench: Player[];
  /** True when no eligible youth player is available (youth rule) or fewer than 11 fit players. */
  forfeit: boolean;
}

export const YOUTH_MAX_AGE = 21;

export function isYouthEligible(p: Player): boolean {
  return p.nationality === 'Polska' && p.age <= YOUTH_MAX_AGE;
}

export function isAvailable(p: Player): boolean {
  return p.injuryWeeks === 0 && p.suspended === 0;
}

export function selectionScore(p: Player, slot: Position, coach: Coach | undefined): number {
  const fit = coach ? fitFor(p, coach.philosophy) : 50;
  const formFactor = 0.9 + 0.02 * p.form;
  const fatigueFactor = p.fatigue > 60 ? 0.9 : 1;
  return slotRating(p, slot) * fitMultiplier(fit) * formFactor * fatigueFactor;
}

/** The coach picks the XI himself: best score per slot, then enforces the youth rule. */
export function pickLineup(squad: Player[], coach: Coach | undefined): Lineup {
  const slots = coach ? PHILOSOPHIES[coach.philosophy].slots : PHILOSOPHIES.pressing.slots;
  const available = squad.filter(isAvailable);
  const used = new Set<string>();
  const xi: LineupSlot[] = [];
  // Fill scarce slots first (GK, then strikers / wide players) so generalists go where needed.
  const order = slots.map((s, i) => ({ s, i })).sort((a, b) => slotPriority(a.s) - slotPriority(b.s));
  const filled: (LineupSlot | undefined)[] = new Array(slots.length);
  for (const { s, i } of order) {
    let best: Player | undefined;
    let bestScore = -1;
    for (const p of available) {
      if (used.has(p.id)) continue;
      const sc = selectionScore(p, s, coach);
      if (sc > bestScore) {
        bestScore = sc;
        best = p;
      }
    }
    if (best) {
      used.add(best.id);
      filled[i] = { player: best, slot: s };
    }
  }
  for (const f of filled) if (f) xi.push(f);
  if (xi.length < 11) return { xi, bench: [], forfeit: true };

  if (!xi.some((x) => isYouthEligible(x.player))) {
    const youths = available.filter((p) => isYouthEligible(p) && !used.has(p.id));
    if (youths.length === 0) return { xi, bench: [], forfeit: true };
    let bestSwap: { idx: number; youth: Player; loss: number } | undefined;
    xi.forEach((x, idx) => {
      for (const y of youths) {
        const loss = selectionScore(x.player, x.slot, coach) - selectionScore(y, x.slot, coach);
        if (!bestSwap || loss < bestSwap.loss) bestSwap = { idx, youth: y, loss };
      }
    });
    if (bestSwap) {
      used.delete(xi[bestSwap.idx].player.id);
      used.add(bestSwap.youth.id);
      xi[bestSwap.idx] = { player: bestSwap.youth, slot: xi[bestSwap.idx].slot };
    }
  }

  const bench = available
    .filter((p) => !used.has(p.id))
    .sort((a, b) => selectionScore(b, b.position, coach) - selectionScore(a, a.position, coach))
    .slice(0, 9);
  return { xi, bench, forfeit: false };
}

function slotPriority(s: Position): number {
  return { GK: 0, ST: 1, W: 2, FB: 3, CB: 4, DM: 5, CM: 6 }[s];
}

const LINE_WEIGHTS: Record<Position, { a: number; m: number; d: number }> = {
  GK: { a: 0, m: 0, d: 3 },
  CB: { a: 0, m: 0, d: 2 },
  FB: { a: 0.4, m: 0.4, d: 1.2 },
  DM: { a: 0, m: 1.2, d: 1 },
  CM: { a: 0.5, m: 1.5, d: 0 },
  W: { a: 1.2, m: 0.5, d: 0 },
  ST: { a: 1.8, m: 0, d: 0 },
};

export interface TeamStrength {
  attack: number;
  midfield: number;
  defence: number;
  teamFit: number;
  multiplier: number;
}

export function teamStrength(lineup: Lineup, coach: Coach | undefined): TeamStrength {
  let a = 0, m = 0, d = 0, wa = 0, wm = 0, wd = 0, fitSum = 0, moraleSum = 0, fatigueSum = 0;
  for (const { player, slot } of lineup.xi) {
    const r = slotRating(player, slot);
    const w = LINE_WEIGHTS[slot];
    a += r * w.a; wa += w.a;
    m += r * w.m; wm += w.m;
    d += r * w.d; wd += w.d;
    fitSum += coach ? fitFor(player, coach.philosophy) : 50;
    moraleSum += player.morale;
    fatigueSum += player.fatigue;
  }
  const n = lineup.xi.length || 1;
  const teamFit = fitSum / n;
  const morale = 0.95 + ((moraleSum / n - 1) / 9) * 0.1;
  const fatigue = 1 - 0.05 * (fatigueSum / n / 100);
  const multiplier = fitMultiplier(teamFit) * tacticsMultiplier(coach) * morale * fatigue;
  return {
    attack: (a / (wa || 1)) * multiplier,
    midfield: (m / (wm || 1)) * multiplier,
    defence: (d / (wd || 1)) * multiplier,
    teamFit,
    multiplier,
  };
}

/** Tunable constants, set by the calibration test. */
export const MODEL = {
  homeBase: 1.3,
  awayBase: 0.84,
  attackExp: 3.0,
  midfieldExp: 0.9,
  /** Chance that a one-goal game ends level instead (real leagues have more draws than independent Poisson). */
  drawBoost: 0.14,
};

export function expectedGoals(own: TeamStrength, opp: TeamStrength, home: boolean): number {
  const base = home ? MODEL.homeBase : MODEL.awayBase;
  const raw = base * Math.pow(own.attack / opp.defence, MODEL.attackExp) * Math.pow(own.midfield / opp.midfield, MODEL.midfieldExp);
  // Soft cap: big mismatches still win comfortably, but 8:0 or 9:0 should stay a rare freak result.
  return raw <= 2.6 ? raw : Math.min(4.2, 2.6 + (raw - 2.6) * 0.35);
}

interface SideCtx {
  side: 'home' | 'away';
  lineup: Lineup;
  coach: Coach | undefined;
  strength: TeamStrength;
  lambda: number;
  goals: number;
  /** playerId -> [minuteOn, minuteOff] */
  onPitch: Map<string, [number, number]>;
  slotOf: Map<string, Position>;
}

export function simulateMatch(
  rng: Rng,
  homeSquad: Player[],
  awaySquad: Player[],
  homeCoach: Coach | undefined,
  awayCoach: Coach | undefined,
): MatchResult {
  const hl = pickLineup(homeSquad, homeCoach);
  const al = pickLineup(awaySquad, awayCoach);
  if (hl.forfeit || al.forfeit) {
    const homeLoses = hl.forfeit;
    return {
      homeGoals: homeLoses ? 0 : 3,
      awayGoals: homeLoses ? 3 : 0,
      walkover: homeLoses ? 'away' : 'home',
      events: [],
      homeStats: emptyTeamStats(),
      awayStats: emptyTeamStats(),
      ratings: [],
    };
  }
  const hs = teamStrength(hl, homeCoach);
  const as = teamStrength(al, awayCoach);
  const home: SideCtx = mkSide('home', hl, homeCoach, hs, expectedGoals(hs, as, true));
  const away: SideCtx = mkSide('away', al, awayCoach, as, expectedGoals(as, hs, false));
  home.goals = rng.poisson(home.lambda);
  away.goals = rng.poisson(away.lambda);
  if (Math.abs(home.goals - away.goals) === 1 && rng.chance(MODEL.drawBoost)) {
    if (home.goals < away.goals) home.goals++;
    else away.goals++;
  }

  const events: MatchEvent[] = [];
  for (const s of [home, away]) makeSubs(rng, s, events);
  for (const s of [home, away]) makeGoals(rng, s, events);
  for (const s of [home, away]) makeDiscipline(rng, s, events);
  events.sort((a, b) => a.minute - b.minute);

  const homeStats = makeStats(rng, home, away);
  const awayStats = makeStats(rng, away, home);
  awayStats.possession = 100 - homeStats.possession;
  const ratings = [...makeRatings(rng, home, away, events), ...makeRatings(rng, away, home, events)];

  return { homeGoals: home.goals, awayGoals: away.goals, events, homeStats, awayStats, ratings };
}

function mkSide(side: 'home' | 'away', lineup: Lineup, coach: Coach | undefined, strength: TeamStrength, lambda: number): SideCtx {
  const onPitch = new Map<string, [number, number]>();
  const slotOf = new Map<string, Position>();
  for (const x of lineup.xi) {
    onPitch.set(x.player.id, [0, 90]);
    slotOf.set(x.player.id, x.slot);
  }
  return { side, lineup, coach, strength, lambda, goals: 0, onPitch, slotOf };
}

function makeSubs(rng: Rng, s: SideCtx, events: MatchEvent[]) {
  const outfield = s.lineup.xi.filter((x) => x.slot !== 'GK');
  const candidates = rng.shuffle([...outfield]).sort((a, b) => a.player.attrs.stamina - b.player.attrs.stamina).slice(0, 5);
  const off = rng.shuffle(candidates).slice(0, 3);
  const benchLeft = [...s.lineup.bench];
  for (const x of off) {
    let bestIdx = -1;
    let best = -1;
    benchLeft.forEach((b, i) => {
      if (b.position === 'GK') return;
      const sc = slotRating(b, x.slot);
      if (sc > best) {
        best = sc;
        bestIdx = i;
      }
    });
    if (bestIdx < 0) continue;
    const on = benchLeft.splice(bestIdx, 1)[0];
    const minute = rng.int(55, 85);
    s.onPitch.set(x.player.id, [0, minute]);
    s.onPitch.set(on.id, [minute, 90]);
    s.slotOf.set(on.id, x.slot);
    events.push({ minute, type: 'sub', side: s.side, playerId: x.player.id, otherId: on.id });
  }
}

function playersAt(s: SideCtx, minute: number): { player: Player; slot: Position }[] {
  const all = [...s.lineup.xi.map((x) => x.player), ...s.lineup.bench];
  const out: { player: Player; slot: Position }[] = [];
  for (const p of all) {
    const span = s.onPitch.get(p.id);
    if (span && minute > span[0] && minute <= span[1]) out.push({ player: p, slot: s.slotOf.get(p.id)! });
  }
  return out;
}

const SCORER_W: Record<Position, number> = { GK: 0, CB: 0.35, FB: 0.25, DM: 0.3, CM: 0.8, W: 1.5, ST: 3 };
const ASSIST_W: Record<Position, number> = { GK: 0.05, CB: 0.3, FB: 1, DM: 0.8, CM: 2, W: 2, ST: 1 };

function makeGoals(rng: Rng, s: SideCtx, events: MatchEvent[]) {
  for (let g = 0; g < s.goals; g++) {
    const minute = rng.chance(0.06) ? 90 + rng.int(1, 5) : rng.int(1, 90);
    const m = Math.min(minute, 90);
    const on = playersAt(s, m);
    if (on.length === 0) continue;
    const scorer = rng.weighted(on, (x) => SCORER_W[x.slot] * (x.slot === 'CB' ? x.player.attrs.strength : x.player.attrs.finishing));
    let assistId: string | undefined;
    if (rng.chance(0.78)) {
      const mates = on.filter((x) => x.player.id !== scorer.player.id);
      if (mates.length) assistId = rng.weighted(mates, (x) => ASSIST_W[x.slot] * x.player.attrs.passing).player.id;
    }
    events.push({ minute, type: 'goal', side: s.side, playerId: scorer.player.id, assistId });
  }
}

function makeDiscipline(rng: Rng, s: SideCtx, events: MatchEvent[]) {
  const all = [...s.lineup.xi.map((x) => x.player), ...s.lineup.bench].filter((p) => s.onPitch.has(p.id));
  for (const p of all) {
    const [from, to] = s.onPitch.get(p.id)!;
    const share = (to - from) / 90;
    if (rng.chance(0.004 * share)) {
      events.push({ minute: rng.int(from + 1, to), type: 'red', side: s.side, playerId: p.id });
    } else if (rng.chance(0.11 * share * (1 + (12 - p.attrs.decisions) / 20))) {
      events.push({ minute: rng.int(from + 1, to), type: 'yellow', side: s.side, playerId: p.id });
    }
    if (rng.chance(0.014 * share * (1.4 - (p.attrs.stamina / 20) * 0.8))) {
      events.push({ minute: rng.int(from + 1, to), type: 'injury', side: s.side, playerId: p.id });
    }
  }
}

function emptyTeamStats(): TeamMatchStats {
  return { possession: 50, shots: 0, shotsOnTarget: 0, xg: 0, corners: 0 };
}

function makeStats(rng: Rng, s: SideCtx, opp: SideCtx): TeamMatchStats {
  const possession = clamp(
    Math.round(50 + 40 * ((s.strength.midfield - opp.strength.midfield) / (s.strength.midfield + opp.strength.midfield)) * 2 + rng.normal(0, 3)),
    28,
    72,
  );
  const shots = Math.max(s.goals + 1, rng.poisson(4 + s.lambda * 5.5));
  let onTarget = s.goals;
  for (let i = 0; i < shots - s.goals; i++) if (rng.chance(0.28)) onTarget++;
  const xg = Math.max(Math.round(s.lambda * rng.float(0.75, 1.25) * 10) / 10, Math.round(s.goals * 0.35 * 10) / 10);
  return { possession, shots, shotsOnTarget: onTarget, xg, corners: rng.poisson(4.6 * (possession / 50)) };
}

function makeRatings(rng: Rng, s: SideCtx, opp: SideCtx, events: MatchEvent[]): PlayerRating[] {
  const result = Math.sign(s.goals - opp.goals);
  const avg = s.lineup.xi.reduce((sum, x) => sum + slotRating(x.player, x.slot), 0) / s.lineup.xi.length;
  const out: PlayerRating[] = [];
  for (const [pid, [from, to]] of s.onPitch) {
    const minutes = to - from;
    if (minutes <= 0) continue;
    const slot = s.slotOf.get(pid)!;
    const player = [...s.lineup.xi.map((x) => x.player), ...s.lineup.bench].find((p) => p.id === pid)!;
    let r = 6.4 + result * 0.35;
    r += (slotRating(player, slot) - avg) / 20;
    for (const e of events) {
      if (e.side !== s.side) continue;
      if (e.type === 'goal' && e.playerId === pid) r += 0.9;
      if (e.type === 'goal' && e.assistId === pid) r += 0.5;
      if (e.type === 'yellow' && e.playerId === pid) r -= 0.3;
      if (e.type === 'red' && e.playerId === pid) r -= 1.5;
    }
    if (slot === 'GK' || slot === 'CB' || slot === 'FB' || slot === 'DM') {
      if (opp.goals === 0) r += slot === 'DM' ? 0.2 : 0.5;
      else r -= opp.goals * (slot === 'GK' ? 0.25 : 0.15);
    }
    r += rng.normal(0, minutes < 45 ? 0.25 : 0.45);
    out.push({ playerId: pid, rating: Math.round(clamp(r, 3, 10) * 10) / 10, minutes, side: s.side });
  }
  return out;
}
