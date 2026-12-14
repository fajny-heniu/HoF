// Generates a fresh fictional Ekstraliga: 16 clubs, squads, coaches, fixtures.
import { CLUB_COLORS, CLUB_CORES, CLUB_PREFIXES, FOREIGN_POOLS, POLISH_FIRST_NAMES, POLISH_LAST_NAMES, TOWNS } from './names';
import { OUTFIELD_ATTRS, POSITION_WEIGHTS, clamp, overallAt } from './ratings';
import { expectedWage, marketValue, roundMoney } from './economy';
import { Rng } from './rng';
import { buildFixtures } from './schedule';
import type {
  AttrKey, Attributes, Club, Coach, Difficulty, GameState, Personality, PhilosophyId, Player, Position, SquadRole,
} from './types';

export const START_YEAR = 2027;

interface Ctx {
  rng: Rng;
  nextId: number;
  seasonYear: number;
}

function id(ctx: Ctx, prefix: string): string {
  ctx.nextId += 1;
  return `${prefix}${ctx.nextId}`;
}

const DIFFICULTY_PLAN: Difficulty[] = [1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5];

interface TierSpec {
  budget: [number, number];
  reputation: [number, number];
  quality: number;
  stadium: [number, number];
  fans: [number, number];
  wageFill: number;
  target: number;
  problem: string;
}

export const TIERS: Record<Difficulty, TierSpec> = {
  1: { budget: [70, 120], reputation: [75, 88], quality: 71, stadium: [25, 40], fans: [75, 95], wageFill: 0.8, target: 6, problem: 'Brak większych problemów, ale zarząd oczekuje pucharów.' },
  2: { budget: [45, 70], reputation: [62, 75], quality: 67, stadium: [15, 28], fans: [60, 80], wageFill: 0.85, target: 8, problem: 'Jedna z gwiazd chce odejść.' },
  3: { budget: [30, 45], reputation: [50, 62], quality: 63, stadium: [10, 18], fans: [45, 65], wageFill: 0.9, target: 10, problem: 'Pensje na 90% limitu, wiele kontraktów kończy się w tym sezonie.' },
  4: { budget: [15, 30], reputation: [38, 50], quality: 60, stadium: [5, 12], fans: [30, 50], wageFill: 0.95, target: 13, problem: 'Mały budżet, pensje na 95% limitu, słabsza pozycja u agentów.' },
  5: { budget: [8, 15], reputation: [30, 40], quality: 57, stadium: [3, 7], fans: [20, 40], wageFill: 0.98, target: 13, problem: 'Beniaminek z długiem i niecierpliwym prezesem.' },
};

const PERSONALITIES: Personality[] = ['Lider', 'Profesjonalista', 'Ambitny', 'Spokojny', 'Kapryśny', 'Najemnik'];
const PHILOSOPHY_IDS: PhilosophyId[] = ['pressing', 'possession', 'counter', 'direct', 'wings', 'lowblock'];

export function generateWorld(seed: number, userClubIndex: number | null = null): GameState {
  const rng = new Rng(seed);
  const ctx: Ctx = { rng, nextId: 0, seasonYear: START_YEAR };
  const towns = rng.shuffle([...TOWNS]);
  const cores = rng.shuffle([...CLUB_CORES]);
  const colors = rng.shuffle([...CLUB_COLORS]);
  const difficulties = rng.shuffle([...DIFFICULTY_PLAN]);

  const clubs: Club[] = [];
  const players: Player[] = [];
  const coaches: Coach[] = [];

  for (let i = 0; i < 16; i++) {
    const difficulty = difficulties[i];
    const tier = TIERS[difficulty];
    const town = towns[i];
    const core = cores[i];
    const prefix = rng.pick(CLUB_PREFIXES);
    const name = `${prefix ? prefix + ' ' : ''}${core} ${town}`;
    const budget = rng.int(tier.budget[0], tier.budget[1]) * 1_000_000;
    const club: Club = {
      id: id(ctx, 'c'),
      name,
      shortName: `${core} ${town.split(' ')[0].slice(0, 3)}.`,
      nick: core,
      city: town,
      colors: colors[i % colors.length],
      reputation: rng.int(tier.reputation[0], tier.reputation[1]),
      difficulty,
      stadium: rng.int(tier.stadium[0], tier.stadium[1]) * 1000,
      fanBase: rng.int(tier.fans[0], tier.fans[1]),
      coachId: null,
      finances: {
        annualBudget: budget,
        wageLimit: 0,
        transferBudget: roundMoney(budget * rng.float(0.05, 0.12)),
        balance: difficulty === 5 ? -roundMoney(budget * 0.15) : roundMoney(budget * 0.05),
        seasonIncome: 0,
        seasonExpenses: 0,
      },
      targetPosition: tier.target,
      startProblem: tier.problem,
    };
    clubs.push(club);

    const squad = generateSquad(ctx, club, tier);
    players.push(...squad);

    // Scale wages so the bill sits at the tier's share of the limit.
    const limit = roundMoney((budget * 0.6) / 12);
    const bill = squad.reduce((s, p) => s + p.contract.wage, 0);
    const factor = (limit * tier.wageFill) / bill;
    for (const p of squad) p.contract.wage = Math.max(2_000, roundMoney(p.contract.wage * factor));
    club.finances.wageLimit = limit;

    const coach = generateCoach(ctx, club.id, difficulty);
    coaches.push(coach);
    club.coachId = coach.id;
  }

  for (let i = 0; i < 8; i++) coaches.push(generateCoach(ctx, null, rng.pick([2, 3, 3, 4, 4, 5] as Difficulty[])));

  const fixtures = buildFixtures(rng, clubs.map((c) => c.id), () => id(ctx, 'f'));
  const userClubId = clubs[userClubIndex ?? 0].id;

  return {
    version: 1,
    seed,
    rngState: rng.state,
    idCounter: ctx.nextId,
    seasonYear: START_YEAR,
    week: 1,
    userClubId,
    clubs,
    players,
    coaches,
    fixtures,
    inbox: [],
    objectives: [],
    boardTrust: 60,
    fanMood: 60,
    coachTrust: 55,
    sacked: false,
    seasonOver: false,
  };
}

const SQUAD_POSITIONS: Position[] = [
  'GK', 'GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'CB', 'FB', 'FB', 'FB', 'FB',
  'DM', 'DM', 'DM', 'CM', 'CM', 'CM', 'CM', 'W', 'W', 'W', 'W', 'ST', 'ST', 'ST', 'ST',
];
const OUTFIELD_POSITIONS: Position[] = ['CB', 'FB', 'DM', 'CM', 'W', 'ST'];

function generateSquad(ctx: Ctx, club: Club, tier: TierSpec): Player[] {
  const { rng } = ctx;
  const positions = rng.shuffle([...SQUAD_POSITIONS, rng.pick(OUTFIELD_POSITIONS)]);
  const nStars = rng.int(1, 2);
  const nVets = rng.int(3, 4);
  const nSale = rng.int(4, 6);
  const nYouth = rng.int(13, 15);
  const nSolid = 28 - nStars - nVets - nSale - nYouth;

  const roles: SquadRole[] = [
    ...Array<SquadRole>(nStars).fill('gwiazda'),
    ...Array<SquadRole>(nVets).fill('weteran'),
    ...Array<SquadRole>(nSale).fill('na-sprzedaz'),
    ...Array<SquadRole>(Math.max(0, nSolid)).fill('solidny'),
    ...Array<SquadRole>(nYouth).fill('wychowanek'),
  ];

  // Stars go to outfield slots; everybody else fills the rest in order.
  const outfieldIdx = positions.map((p, i) => (p !== 'GK' ? i : -1)).filter((i) => i >= 0);
  const starSlots = new Set(rng.shuffle(outfieldIdx).slice(0, nStars));
  const others = roles.filter((r) => r !== 'gwiazda');
  rng.shuffle(others);

  const squad: Player[] = [];
  let otherI = 0;
  positions.forEach((pos, i) => {
    const role: SquadRole = starSlots.has(i) ? 'gwiazda' : others[otherI++];
    squad.push(generatePlayer(ctx, club, pos, role, tier.quality));
  });
  return squad;
}

function roleProfile(rng: Rng, role: SquadRole, q: number): { age: number; ovr: number } {
  switch (role) {
    case 'gwiazda':
      return { age: rng.int(25, 30), ovr: q + rng.int(8, 12) };
    case 'weteran':
      return { age: rng.int(31, 35), ovr: q + rng.int(-3, 3) };
    case 'na-sprzedaz':
      return { age: rng.int(23, 28), ovr: q + rng.int(1, 5) };
    case 'solidny':
      return { age: rng.int(24, 30), ovr: q + rng.int(-4, 2) };
    case 'wychowanek':
      return { age: rng.int(17, 21), ovr: q - rng.int(5, 17) };
  }
}

export function generatePlayer(ctx: Ctx, club: Club, pos: Position, role: SquadRole, quality: number): Player {
  const { rng } = ctx;
  const { age, ovr: targetOvr } = roleProfile(rng, role, quality);
  const foreign = role !== 'wychowanek' && rng.chance(0.3);
  let firstName: string;
  let lastName: string;
  let nationality = 'Polska';
  if (foreign) {
    const pool = rng.pick(FOREIGN_POOLS);
    firstName = rng.pick(pool.first);
    lastName = rng.pick(pool.last);
    nationality = pool.nationality;
  } else {
    firstName = rng.pick(POLISH_FIRST_NAMES);
    lastName = rng.pick(POLISH_LAST_NAMES);
  }

  const attrs = generateAttributes(rng, pos, targetOvr, age);
  const ovr = overallAt(attrs, pos);

  let potential = ovr;
  if (role === 'wychowanek') {
    const golden = rng.chance(0.08);
    potential = clamp(ovr + (golden ? rng.int(25, 35) : rng.int(5, 25)), ovr, 92);
  } else if (age <= 24) {
    potential = ovr + rng.int(0, 8);
  }

  const personality =
    role === 'weteran' && rng.chance(0.5) ? 'Lider' : role === 'gwiazda' && rng.chance(0.3) ? 'Ambitny' : rng.pick(PERSONALITIES);

  const y = ctx.seasonYear;
  let endsSeason: number;
  switch (role) {
    case 'weteran':
      endsSeason = rng.chance(0.6) ? y : y + 1;
      break;
    case 'na-sprzedaz':
      endsSeason = y + rng.int(0, 1);
      break;
    case 'gwiazda':
      endsSeason = y + rng.int(1, 3);
      break;
    case 'wychowanek':
      endsSeason = y + (rng.chance(0.3) ? 0 : rng.int(1, 2));
      break;
    default:
      endsSeason = y + (rng.chance(0.3) ? 0 : rng.int(1, 3));
  }

  const repFactor = 0.7 + (club.reputation / 100) * 0.6;
  const roleBump = role === 'gwiazda' ? 1.3 : role === 'weteran' ? 1.25 : role === 'wychowanek' ? 0.6 : 1;
  const wage = roundMoney(expectedWage(ovr) * repFactor * roleBump * rng.float(0.85, 1.2));

  const altPositions: Position[] = [];
  const neighbours: Partial<Record<Position, Position[]>> = {
    CB: ['FB', 'DM'], FB: ['W', 'CB'], DM: ['CM', 'CB'], CM: ['DM', 'W'], W: ['FB', 'ST', 'CM'], ST: ['W'],
  };
  if (pos !== 'GK' && rng.chance(0.55)) {
    const options = neighbours[pos] ?? [];
    altPositions.push(rng.pick(options));
  }

  const p: Player = {
    id: id(ctx, 'p'),
    firstName,
    lastName,
    nationality,
    age,
    position: pos,
    altPositions,
    attrs,
    professionalism: rng.int(4, 18),
    potential,
    personality,
    clubId: club.id,
    homegrown: role === 'wychowanek',
    squadRole: role,
    contract: { wage, endsSeason },
    form: 6,
    morale: rng.int(5, 8),
    fatigue: 0,
    injuryWeeks: 0,
    suspended: 0,
    recentRatings: [],
    stats: emptyStats(),
  };
  if (role === 'gwiazda') p.contract.releaseClause = roundMoney(marketValue(p, y) * rng.float(1.8, 2.6));
  return p;
}

export function emptyStats() {
  return { apps: 0, minutes: 0, goals: 0, assists: 0, cleanSheets: 0, yellow: 0, red: 0, ratingSum: 0, ratedApps: 0 };
}

function generateAttributes(rng: Rng, pos: Position, targetOvr: number, age: number): Attributes {
  const base = targetOvr / 5;
  const weights = POSITION_WEIGHTS[pos];
  const attrs = {} as Attributes;
  for (const k of [...OUTFIELD_ATTRS, 'goalkeeping'] as AttrKey[]) {
    let v: number;
    if (k === 'goalkeeping') v = pos === 'GK' ? base + rng.normal(0.5, 1) : rng.int(1, 4);
    else if (weights[k]) v = base + rng.normal(0.3, 1.6);
    else v = base - 2 + rng.normal(0, 2.4);
    if (pos === 'GK' && k !== 'goalkeeping' && !weights[k]) v = base - 5 + rng.normal(0, 2);
    attrs[k] = v;
  }
  if (age >= 31) {
    attrs.pace -= 2;
    attrs.stamina -= 1.5;
    attrs.decisions += 1;
    attrs.composure += 1;
  } else if (age <= 20) {
    attrs.pace += 1;
    attrs.decisions -= 1;
    attrs.composure -= 1;
  }
  // Nudge position-relevant attributes until the overall hits the target.
  for (let pass = 0; pass < 4; pass++) {
    const rounded = roundAttrs(attrs);
    const delta = targetOvr - overallAt(rounded, pos);
    if (delta === 0) break;
    for (const k of Object.keys(weights) as AttrKey[]) attrs[k] += delta / 5;
  }
  return roundAttrs(attrs);
}

function roundAttrs(a: Attributes): Attributes {
  const out = {} as Attributes;
  for (const k of Object.keys(a) as AttrKey[]) out[k] = clamp(Math.round(a[k]), 1, 20);
  return out;
}

export function generateCoach(ctx: Ctx, clubId: string | null, difficulty: Difficulty): Coach {
  const { rng } = ctx;
  const quality = { 1: 15, 2: 13, 3: 11, 4: 10, 5: 9 }[difficulty];
  const skill = () => clamp(quality + rng.int(-3, 3), 1, 20);
  return {
    id: id(ctx, 'k'),
    firstName: rng.pick(POLISH_FIRST_NAMES),
    lastName: rng.pick(POLISH_LAST_NAMES),
    age: rng.int(36, 64),
    philosophy: rng.pick(PHILOSOPHY_IDS),
    tactics: skill(),
    manManagement: skill(),
    youth: skill(),
    motivation: skill(),
    personality: rng.pick(['Lojalny', 'Ambitny', 'Konfliktowy', 'Spokojny'] as const),
    wage: roundMoney((30_000 + (6 - difficulty) * 20_000) * rng.float(0.8, 1.2)),
    contractEndsSeason: ctx.seasonYear + rng.int(0, 2),
    clubId,
  };
}
