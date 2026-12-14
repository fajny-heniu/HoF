// Week-by-week game loop: matches, reports, board, finances and inbox.
import { pickLineup, simulateMatch } from './match';
import { buildReport, weakestPosition } from './report';
import { PHILOSOPHIES, fitFor, overall, clamp } from './ratings';
import { Rng } from './rng';
import { LAST_WEEK, MID_SEASON_REVIEW_WEEK, ROUND_WEEKS, SUMMER_DEADLINE_WEEK, WINTER_DEADLINE_WEEK, formatWeekDate } from './schedule';
import { computeTable, positionOf } from './table';
import { formatMoney, wageBill } from './economy';
import type { Club, Coach, Fixture, GameState, InboxCategory, Objective, Player } from './types';

export function userClub(s: GameState): Club {
  return s.clubs.find((c) => c.id === s.userClubId)!;
}

export function clubCoach(s: GameState, clubId: string): Coach | undefined {
  const club = s.clubs.find((c) => c.id === clubId);
  return s.coaches.find((k) => k.id === club?.coachId);
}

export function squadOf(s: GameState, clubId: string): Player[] {
  return s.players.filter((p) => p.clubId === clubId);
}

function nextId(s: GameState, prefix: string): string {
  s.idCounter += 1;
  return `${prefix}${s.idCounter}`;
}

export function addMessage(
  s: GameState,
  category: InboxCategory,
  from: string,
  title: string,
  body: string,
  extra: { fixtureId?: string; playerId?: string } = {},
) {
  s.inbox.unshift({ id: nextId(s, 'm'), week: s.week, category, from, title, body, read: false, ...extra });
}

/** Called once the user picks a club. Sets objectives and the opening inbox. */
export function startCareer(s: GameState, clubId: string): GameState {
  s.userClubId = clubId;
  const club = userClub(s);
  const coach = clubCoach(s, clubId);
  s.objectives = buildObjectives(club);
  s.boardTrust = club.difficulty === 5 ? 50 : 60;
  s.fanMood = 55;
  s.coachTrust = 55;
  addMessage(
    s,
    'zarzad',
    'Prezes klubu',
    'Witamy w klubie. Oto cele na sezon',
    `Dzień dobry, dyrektorze. Cieszę się, że jest Pan z nami.\n\nCele na sezon ${s.seasonYear}/${String(s.seasonYear + 1).slice(2)}:\n` +
      s.objectives.map((o) => `• ${o.text} (waga ${Math.round(o.weight * 100)}%)`).join('\n') +
      `\n\nBudżet płacowy: ${formatMoney(club.finances.wageLimit)} miesięcznie. Obecnie wydajemy ${formatMoney(wageBill(s.players, clubId))}.\n` +
      `Budżet transferowy: ${formatMoney(club.finances.transferBudget)}.\n\nNajważniejszy problem na start: ${club.startProblem}`,
  );
  if (coach) {
    const phil = PHILOSOPHIES[coach.philosophy];
    const squad = squadOf(s, clubId);
    const xi = pickLineup(squad, coach).xi;
    const teamFit = Math.round(xi.reduce((sum, x) => sum + fitFor(x.player, coach.philosophy), 0) / Math.max(1, xi.length));
    addMessage(
      s,
      'trener',
      `${coach.firstName} ${coach.lastName}, trener`,
      'Moja filozofia i stan kadry',
      `Gram w stylu „${phil.name}” (${phil.formation}). ${phil.description}\n\nObecna jedenastka pasuje do mojego stylu na ${teamFit}/100. ` +
        `Najważniejsze dla mnie cechy to: ${phil.keyAttrs.map(attrPl).join(', ')}. Pod nie szukajmy piłkarzy.`,
    );
  }
  const expiring = squadOf(s, clubId).filter((p) => p.contract.endsSeason <= s.seasonYear);
  if (expiring.length) {
    addMessage(
      s,
      'kadra',
      'Dział kadr',
      `${expiring.length} kontraktów kończy się w tym sezonie`,
      `Po sezonie wygasają umowy:\n` +
        expiring
          .sort((a, b) => overall(b) - overall(a))
          .map((p) => `• ${p.firstName} ${p.lastName} (${p.age} l., ocena ${overall(p)})`)
          .join('\n') +
        `\n\nRozmowy o przedłużeniach będą możliwe w kolejnym etapie gry.`,
    );
  }
  return s;
}

function attrPl(k: string): string {
  return (
    {
      passing: 'podanie', dribbling: 'drybling', finishing: 'wykończenie', defending: 'obrona', pace: 'szybkość',
      stamina: 'wytrzymałość', strength: 'siła', workRate: 'pracowitość', decisions: 'decyzje', composure: 'opanowanie',
    } as Record<string, string>
  )[k] ?? k;
}

function buildObjectives(club: Club): Objective[] {
  const t = club.targetPosition;
  const sport = t <= 6 ? 'Miejsce w pierwszej szóstce' : t <= 8 ? 'Miejsce w pierwszej ósemce' : t <= 10 ? 'Miejsce w górnej połowie lub tuż pod nią (do 10.)' : 'Utrzymanie (najwyżej 13. miejsce)';
  return [
    { kind: 'sportowy', text: sport, weight: 0.5 },
    { kind: 'finansowy', text: 'Saldo sezonu nie gorsze niż −2 mln zł', weight: 0.3 },
    { kind: 'rozwojowy', text: 'Dwóch wychowanków z co najmniej 500 minutami w lidze', weight: 0.2 },
  ];
}

export function fixturesOfWeek(s: GameState, week: number): Fixture[] {
  return s.fixtures.filter((f) => f.week === week);
}

export function nextUserFixture(s: GameState): Fixture | undefined {
  return s.fixtures
    .filter((f) => !f.result && (f.homeId === s.userClubId || f.awayId === s.userClubId))
    .sort((a, b) => a.week - b.week)[0];
}

/** Advance one week. Mutates and returns the state (callers pass a clone). */
export function advanceWeek(s: GameState): GameState {
  if (s.seasonOver || s.sacked) return s;
  const rng = new Rng(s.rngState);
  const tableBefore = computeTable(s.clubs.map((c) => c.id), s.fixtures);
  const byId = new Map(s.players.map((p) => [p.id, p]));

  for (const f of fixturesOfWeek(s, s.week)) {
    if (f.result) continue;
    const home = s.clubs.find((c) => c.id === f.homeId)!;
    const away = s.clubs.find((c) => c.id === f.awayId)!;
    const homeSquad = squadOf(s, home.id);
    const awaySquad = squadOf(s, away.id);
    const hc = clubCoach(s, home.id);
    const ac = clubCoach(s, away.id);
    const result = simulateMatch(rng, homeSquad, awaySquad, hc, ac);
    f.result = result;
    applyResult(s, f, byId, rng);
    const attendance = Math.round(home.stadium * clamp(0.45 + home.fanBase / 200 + (s.fanMood - 50) / 400, 0.3, 1));
    gateIncome(home, attendance);

    const userSide = home.id === s.userClubId ? 'home' : away.id === s.userClubId ? 'away' : null;
    if (userSide) {
      const opp = userSide === 'home' ? away : home;
      const streak = losingStreak(s, s.userClubId, f.id);
      const coach = userSide === 'home' ? hc : ac;
      const lineup = pickLineup(userSide === 'home' ? homeSquad : awaySquad, coach);
      result.report = buildReport({
        rng,
        result,
        home,
        away,
        userSide,
        players: byId,
        coach,
        coachTrust: s.coachTrust,
        userPos: positionOf(tableBefore, s.userClubId),
        oppPos: positionOf(tableBefore, opp.id),
        userLosingStreak: streak,
        attendance,
        weakestSlot: weakestPosition(lineup.xi),
      });
      updateMoodAfterMatch(s, f, userSide, positionOf(tableBefore, opp.id));
      const ug = userSide === 'home' ? result.homeGoals : result.awayGoals;
      const og = userSide === 'home' ? result.awayGoals : result.homeGoals;
      addMessage(s, 'mecz', 'Raport meczowy', `${result.report.headline} (${ug}:${og})`, result.report.narrative[0], { fixtureId: f.id });
      for (const e of result.events) {
        if (e.type !== 'injury' || e.side !== userSide) continue;
        const p = byId.get(e.playerId);
        if (p) addMessage(s, 'kadra', 'Sztab medyczny', `Kontuzja: ${p.firstName} ${p.lastName}`, `Uraz w ${e.minute}. minucie meczu. Przerwa potrwa ok. ${p.injuryWeeks} tyg.`, { playerId: p.id });
      }
    }
  }

  weeklyFinances(s);
  weeklyRecovery(s, rng);
  weeklyEvents(s);

  s.rngState = rng.state;
  s.week += 1;
  if (s.week > LAST_WEEK) endSeason(s);
  return s;
}

function gateIncome(home: Club, attendance: number) {
  const income = attendance * 35;
  home.finances.balance += income;
  home.finances.seasonIncome += income;
}

function losingStreak(s: GameState, clubId: string, excludeFixtureId: string): number {
  const played = s.fixtures
    .filter((f) => f.result && f.id !== excludeFixtureId && (f.homeId === clubId || f.awayId === clubId))
    .sort((a, b) => b.round - a.round);
  let n = 0;
  for (const f of played) {
    const r = f.result!;
    const mine = f.homeId === clubId ? r.homeGoals : r.awayGoals;
    const theirs = f.homeId === clubId ? r.awayGoals : r.homeGoals;
    if (mine < theirs) n++;
    else break;
  }
  return n;
}

function applyResult(s: GameState, f: Fixture, byId: Map<string, Player>, rng: Rng) {
  const r = f.result!;
  const ratedIds = new Set<string>();
  for (const pr of r.ratings) {
    const p = byId.get(pr.playerId);
    if (!p) continue;
    ratedIds.add(p.id);
    p.stats.apps += 1;
    p.stats.minutes += pr.minutes;
    p.stats.ratingSum += pr.rating;
    p.stats.ratedApps += 1;
    p.recentRatings = [...p.recentRatings, pr.rating].slice(-5);
    p.form = Math.round((p.recentRatings.reduce((a, b) => a + b, 0) / p.recentRatings.length) * 10) / 10;
    p.fatigue = clamp(p.fatigue + pr.minutes / 3, 0, 100);
    const mine = pr.side === 'home' ? r.homeGoals : r.awayGoals;
    const theirs = pr.side === 'home' ? r.awayGoals : r.homeGoals;
    p.morale = clamp(p.morale + (mine > theirs ? 0.4 : mine < theirs ? -0.4 : 0), 1, 10);
    if (theirs === 0 && (p.position === 'GK' || p.position === 'CB' || p.position === 'FB') && pr.minutes >= 60) p.stats.cleanSheets += 1;
  }
  for (const e of r.events) {
    const p = byId.get(e.playerId);
    if (!p) continue;
    if (e.type === 'goal') {
      p.stats.goals += 1;
      if (e.assistId) {
        const a = byId.get(e.assistId);
        if (a) a.stats.assists += 1;
      }
    }
    if (e.type === 'yellow') p.stats.yellow += 1;
    if (e.type === 'red') {
      p.stats.red += 1;
      p.suspended = 1;
    }
    if (e.type === 'injury') p.injuryWeeks = 1 + Math.floor(Math.pow(rng.next(), 2) * 6);
  }
  // Players who stayed out: suspensions served, benched regulars lose a bit of morale.
  for (const clubId of [f.homeId, f.awayId]) {
    const squad = squadOf(s, clubId);
    const ranked = [...squad].sort((a, b) => overall(b) - overall(a));
    ranked.forEach((p, i) => {
      if (ratedIds.has(p.id)) return;
      if (p.suspended > 0 && !r.events.some((e) => e.type === 'red' && e.playerId === p.id)) p.suspended -= 1;
      if (i < 14 && p.injuryWeeks === 0) p.morale = clamp(p.morale - 0.15, 1, 10);
    });
  }
}

function updateMoodAfterMatch(s: GameState, f: Fixture, side: 'home' | 'away', oppPos: number) {
  const r = f.result!;
  const ug = side === 'home' ? r.homeGoals : r.awayGoals;
  const og = side === 'home' ? r.awayGoals : r.homeGoals;
  const club = userClub(s);
  // Expectation: compare opponent's table spot with our target.
  const favourite = oppPos === 0 ? 0 : oppPos > club.targetPosition ? 1 : -1;
  let d = ug > og ? 2 : ug < og ? -2 : 0;
  if (ug > og && favourite < 0) d += 1;
  if (ug < og && favourite > 0) d -= 1;
  if (r.walkover && ug < og) d -= 8;
  s.boardTrust = clamp(s.boardTrust + d, 0, 100);
  s.fanMood = clamp(s.fanMood + d * 1.5, 0, 100);
  s.coachTrust = clamp(s.coachTrust + (ug > og ? 1 : ug < og ? -1 : 0), 0, 100);
}

function weeklyFinances(s: GameState) {
  for (const club of s.clubs) {
    const income = (club.finances.annualBudget * 0.8) / 52;
    const wages = (wageBill(s.players, club.id) * 12) / 52;
    const coach = clubCoach(s, club.id);
    const staff = ((coach?.wage ?? 0) * 12) / 52 + (club.finances.annualBudget * 0.12) / 52;
    club.finances.balance += income - wages - staff;
    club.finances.seasonIncome += income;
    club.finances.seasonExpenses += wages + staff;
  }
}

function weeklyRecovery(s: GameState, rng: Rng) {
  for (const p of s.players) {
    p.fatigue = clamp(p.fatigue - 35, 0, 100);
    if (p.injuryWeeks > 0) p.injuryWeeks -= 1;
    if (!p.recentRatings.length) p.form = 6;
  }
  // Rare training injuries keep squads moving.
  for (const p of squadOf(s, s.userClubId)) {
    if (p.injuryWeeks === 0 && rng.chance(0.004)) {
      p.injuryWeeks = rng.int(1, 4);
      addMessage(s, 'kadra', 'Sztab medyczny', `Uraz na treningu: ${p.firstName} ${p.lastName}`, `${p.firstName} ${p.lastName} nie zagra przez ok. ${p.injuryWeeks} tyg.`, { playerId: p.id });
    }
  }
}

function weeklyEvents(s: GameState) {
  const club = userClub(s);
  const w = s.week;
  if (w === 4)
    addMessage(s, 'trener', trainerName(s), 'Ruszamy z obozem', 'Zaczynamy obóz przygotowawczy. Pierwsza kolejka w 7. tygodniu. Jeśli chcesz zmienić trenera, to ostatni dobry moment.');
  if (w === SUMMER_DEADLINE_WEEK || w === WINTER_DEADLINE_WEEK)
    addMessage(s, 'system', 'Rynek', 'Okno transferowe zamknięte', 'Transfery i negocjacje z agentami pojawią się w kolejnym etapie gry.');
  if (w === MID_SEASON_REVIEW_WEEK) {
    const table = computeTable(s.clubs.map((c) => c.id), s.fixtures);
    const pos = positionOf(table, club.id);
    const ok = pos <= club.targetPosition;
    s.boardTrust = clamp(s.boardTrust + (ok ? 8 : -8), 0, 100);
    addMessage(
      s,
      'zarzad',
      'Prezes klubu',
      'Przegląd półrocza',
      `Po rundzie jesiennej jesteśmy na ${pos}. miejscu (cel: najwyżej ${club.targetPosition}.). ` +
        (ok ? 'Zarząd jest zadowolony z kierunku.' : 'Oczekujemy poprawy wiosną.') +
        ` Zaufanie zarządu: ${Math.round(s.boardTrust)}/100.`,
    );
  }
  // Monthly board note during the season.
  if (w > 8 && w < 50 && w % 4 === 0 && w !== MID_SEASON_REVIEW_WEEK) {
    const table = computeTable(s.clubs.map((c) => c.id), s.fixtures);
    const pos = positionOf(table, club.id);
    const diff = club.targetPosition - pos;
    s.boardTrust = clamp(s.boardTrust + (diff >= 0 ? 1 : diff >= -3 ? -1 : -3), 0, 100);
  }
  if (s.boardTrust < 20 && !s.sacked && w > 10 && w % 4 === 1)
    addMessage(s, 'zarzad', 'Prezes klubu', 'Ostrzeżenie', `Zaufanie zarządu spadło do ${Math.round(s.boardTrust)}/100. Jeśli nic się nie zmieni, będziemy musieli się rozstać.`);
  if (s.boardTrust < 10 && !s.sacked) {
    s.sacked = true;
    addMessage(s, 'zarzad', 'Prezes klubu', 'Rozwiązujemy umowę', 'Wyniki są daleko od oczekiwań. Zarząd podjął decyzję o rozwiązaniu współpracy. Dziękujemy za pracę.');
  }
}

function trainerName(s: GameState): string {
  const c = clubCoach(s, s.userClubId);
  return c ? `${c.firstName} ${c.lastName}, trener` : 'Asystent trenera';
}

function endSeason(s: GameState) {
  s.week = LAST_WEEK;
  s.seasonOver = true;
  const club = userClub(s);
  const table = computeTable(s.clubs.map((c) => c.id), s.fixtures);
  const pos = positionOf(table, club.id);
  const sport = pos <= club.targetPosition;
  const balance = club.finances.seasonIncome - club.finances.seasonExpenses;
  const fin = balance >= -2_000_000;
  const youth = squadOf(s, club.id).filter((p) => p.homegrown && p.stats.minutes >= 500).length >= 2;
  const met = [sport, fin, youth];
  const score = met.reduce((sum, m, i) => sum + (m ? s.objectives[i].weight : 0), 0);
  s.boardTrust = clamp(s.boardTrust + (score >= 0.8 ? 15 : score >= 0.5 ? 5 : -20), 0, 100);
  const squad = squadOf(s, club.id);
  const top = [...squad].sort((a, b) => b.stats.goals - a.stats.goals)[0];
  const rated = squad.filter((p) => p.stats.ratedApps >= 10).sort((a, b) => b.stats.ratingSum / b.stats.ratedApps - a.stats.ratingSum / a.stats.ratedApps)[0];
  const verdict =
    score >= 0.8 ? 'Świetny sezon. Zarząd przedłuża z Panem współpracę z pełnym zaufaniem.' : score >= 0.5 ? 'Sezon na plus, choć nie wszystko się udało.' : 'Sezon poniżej oczekiwań. Zarząd ma poważne wątpliwości.';
  s.seasonSummary = {
    finalPosition: pos,
    targetPosition: club.targetPosition,
    objectivesMet: met,
    boardTrust: s.boardTrust,
    topScorer: top && top.stats.goals > 0 ? { playerId: top.id, goals: top.stats.goals } : undefined,
    bestRated: rated ? { playerId: rated.id, rating: Math.round((rated.stats.ratingSum / rated.stats.ratedApps) * 100) / 100 } : undefined,
    verdict,
  };
  addMessage(s, 'zarzad', 'Prezes klubu', 'Podsumowanie sezonu', `${pos}. miejsce (cel: najwyżej ${club.targetPosition}.). ${verdict}`);
}

/** Replace the user's coach. Pays 50% of the remaining contract. */
export function hireCoach(s: GameState, coachId: string): GameState {
  const club = userClub(s);
  const current = clubCoach(s, club.id);
  const next = s.coaches.find((c) => c.id === coachId && c.clubId === null);
  if (!next) return s;
  if (current) {
    const monthsLeft = Math.max(0, (current.contractEndsSeason - s.seasonYear) * 12 + Math.round(((LAST_WEEK - s.week) / 52) * 12));
    const compensation = Math.round(current.wage * monthsLeft * 0.5);
    club.finances.balance -= compensation;
    club.finances.seasonExpenses += compensation;
    current.clubId = null;
    addMessage(s, 'zarzad', 'Dział finansów', `Odprawa dla ${current.firstName[0]}. ${current.lastName}`, `Rozwiązanie kontraktu kosztowało klub ${formatMoney(compensation)}.`);
    s.boardTrust = clamp(s.boardTrust - (s.week > 6 ? 5 : 2), 0, 100);
  }
  next.clubId = club.id;
  next.contractEndsSeason = s.seasonYear + 1;
  club.coachId = next.id;
  s.coachTrust = 60;
  const phil = PHILOSOPHIES[next.philosophy];
  addMessage(s, 'trener', `${next.firstName} ${next.lastName}, trener`, 'Dziękuję za zaufanie', `Gram w stylu „${phil.name}” (${phil.formation}). ${phil.description} Zobaczmy, kto z kadry do tego pasuje.`);
  return s;
}

export function weekLabel(s: GameState): string {
  return `Tydzień ${s.week} · ${formatWeekDate(s.seasonYear, s.week)}`;
}

export function roundOfWeek(week: number): number | undefined {
  const i = ROUND_WEEKS.indexOf(week);
  return i >= 0 ? i + 1 : undefined;
}

