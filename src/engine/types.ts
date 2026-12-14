// Core data model. Everything the game knows lives in one serialisable GameState.

export type Position = 'GK' | 'CB' | 'FB' | 'DM' | 'CM' | 'W' | 'ST';

export const POSITION_LABEL: Record<Position, string> = {
  GK: 'BR',
  CB: 'ŚO',
  FB: 'BO',
  DM: 'ŚPD',
  CM: 'ŚP',
  W: 'SP',
  ST: 'NAP',
};

export type AttrKey =
  | 'passing'
  | 'dribbling'
  | 'finishing'
  | 'defending'
  | 'pace'
  | 'stamina'
  | 'strength'
  | 'workRate'
  | 'decisions'
  | 'composure'
  | 'goalkeeping';

export type Attributes = Record<AttrKey, number>;

export const ATTR_LABEL: Record<AttrKey, string> = {
  passing: 'Podanie',
  dribbling: 'Drybling',
  finishing: 'Wykończenie',
  defending: 'Obrona',
  pace: 'Szybkość',
  stamina: 'Wytrzymałość',
  strength: 'Siła',
  workRate: 'Pracowitość',
  decisions: 'Decyzje',
  composure: 'Opanowanie',
  goalkeeping: 'Bramkarstwo',
};

export type Personality = 'Lider' | 'Profesjonalista' | 'Ambitny' | 'Spokojny' | 'Kapryśny' | 'Najemnik';

/** Where a player sits in the starting-squad template of the user's club. */
export type SquadRole = 'wychowanek' | 'weteran' | 'na-sprzedaz' | 'gwiazda' | 'solidny';

export interface Contract {
  /** Monthly wage in PLN. */
  wage: number;
  /** Season start year in which the contract ends (ends 30 June of startYear + 1). */
  endsSeason: number;
  releaseClause?: number;
}

export interface SeasonStats {
  apps: number;
  minutes: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellow: number;
  red: number;
  ratingSum: number;
  ratedApps: number;
}

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  nationality: string;
  age: number;
  position: Position;
  altPositions: Position[];
  attrs: Attributes;
  /** Hidden 1-20. */
  professionalism: number;
  /** Hidden ceiling 1-100. */
  potential: number;
  personality: Personality;
  clubId: string | null;
  homegrown: boolean;
  squadRole?: SquadRole;
  contract: Contract;
  /** 1-10 */
  form: number;
  /** 1-10 */
  morale: number;
  /** 0-100, rises with matches, falls with rest. */
  fatigue: number;
  injuryWeeks: number;
  /** Matches still to sit out after a red card. */
  suspended: number;
  recentRatings: number[];
  stats: SeasonStats;
}

export type PhilosophyId = 'pressing' | 'possession' | 'counter' | 'direct' | 'wings' | 'lowblock';

export interface Coach {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  philosophy: PhilosophyId;
  /** 1-20 */
  tactics: number;
  manManagement: number;
  youth: number;
  motivation: number;
  personality: 'Lojalny' | 'Ambitny' | 'Konfliktowy' | 'Spokojny';
  wage: number;
  contractEndsSeason: number;
  clubId: string | null;
}

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface ClubFinances {
  /** Expected yearly revenue, PLN. */
  annualBudget: number;
  /** Max monthly wage bill for players. */
  wageLimit: number;
  transferBudget: number;
  /** Current cash balance for the season. */
  balance: number;
  seasonIncome: number;
  seasonExpenses: number;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  /** Core of the name in the nominative, e.g. "Hutnik", used in headlines. */
  nick: string;
  city: string;
  colors: [string, string];
  reputation: number;
  difficulty: Difficulty;
  stadium: number;
  fanBase: number;
  coachId: string | null;
  finances: ClubFinances;
  /** Board expectation: target final league position (1 = title). */
  targetPosition: number;
  startProblem: string;
}

export interface Fixture {
  id: string;
  round: number;
  week: number;
  homeId: string;
  awayId: string;
  result?: MatchResult;
}

export type MatchEventType = 'goal' | 'yellow' | 'red' | 'injury' | 'sub';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  side: 'home' | 'away';
  playerId: string;
  assistId?: string;
  /** For substitutions: who came on. */
  otherId?: string;
}

export interface TeamMatchStats {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  xg: number;
  corners: number;
}

export interface PlayerRating {
  playerId: string;
  rating: number;
  minutes: number;
  side: 'home' | 'away';
}

export interface MatchReport {
  headline: string;
  attendance: number;
  narrative: string[];
  coachQuote: string;
  boardReaction: string;
  fansReaction: string;
}

export interface MatchResult {
  homeGoals: number;
  awayGoals: number;
  walkover?: 'home' | 'away';
  events: MatchEvent[];
  homeStats: TeamMatchStats;
  awayStats: TeamMatchStats;
  ratings: PlayerRating[];
  /** Only for the user's matches. */
  report?: MatchReport;
}

export interface TableRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: ('W' | 'R' | 'P')[];
}

export type InboxCategory = 'zarzad' | 'trener' | 'mecz' | 'kadra' | 'media' | 'system';

export interface InboxMessage {
  id: string;
  week: number;
  category: InboxCategory;
  from: string;
  title: string;
  body: string;
  read: boolean;
  /** Optional link: fixture id for match reports, player id for squad items. */
  fixtureId?: string;
  playerId?: string;
}

export interface Objective {
  kind: 'sportowy' | 'finansowy' | 'rozwojowy';
  text: string;
  weight: number;
}

export interface GameState {
  version: 1;
  seed: number;
  rngState: number;
  idCounter: number;
  seasonYear: number;
  /** 1-52, week 1 starts in early June. */
  week: number;
  userClubId: string;
  clubs: Club[];
  players: Player[];
  coaches: Coach[];
  fixtures: Fixture[];
  inbox: InboxMessage[];
  objectives: Objective[];
  /** 0-100 */
  boardTrust: number;
  /** 0-100 */
  fanMood: number;
  coachTrust: number;
  sacked: boolean;
  seasonOver: boolean;
  seasonSummary?: SeasonSummary;
}

export interface SeasonSummary {
  finalPosition: number;
  targetPosition: number;
  objectivesMet: boolean[];
  boardTrust: number;
  topScorer?: { playerId: string; goals: number };
  bestRated?: { playerId: string; rating: number };
  verdict: string;
}
