// Turns a simulated match into a written report: press headline, match account,
// coach's summary and one-line reactions. Phrases keep club names in the
// nominative (or use "gospodarze"/"goście") so Polish declension stays correct.
import { POSITION_LABEL } from './types';
import { slotRating } from './ratings';
import type { Rng } from './rng';
import type { Club, Coach, MatchEvent, MatchReport, MatchResult, Player, Position } from './types';

export interface ReportContext {
  rng: Rng;
  result: MatchResult;
  home: Club;
  away: Club;
  userSide: 'home' | 'away';
  players: Map<string, Player>;
  coach: Coach | undefined;
  coachTrust: number;
  /** League positions before the match. */
  userPos: number;
  oppPos: number;
  userLosingStreak: number;
  attendance: number;
  weakestSlot?: Position;
}

const name = (p: Player | undefined) => (p ? `${p.firstName[0]}. ${p.lastName}` : 'ktoś');
const surname = (p: Player | undefined) => (p ? p.lastName : 'ktoś');


/** Club nicknames that are plural nouns ("Czarni", "Błękitni") need plural verbs. */
const PLURAL_NICKS = new Set(['Czarni', 'Błękitni']);
function vb(nick: string, verb: string): string {
  if (!PLURAL_NICKS.has(nick)) return verb;
  if (verb.endsWith('uje')) return verb.slice(0, -3) + 'ują';
  if (verb.endsWith('a')) return verb + 'ją';
  return verb;
}

export function buildReport(ctx: ReportContext): MatchReport {
  const { result, home, away, userSide, rng } = ctx;
  const user = userSide === 'home' ? home : away;
  const opp = userSide === 'home' ? away : home;
  const ug = userSide === 'home' ? result.homeGoals : result.awayGoals;
  const og = userSide === 'home' ? result.awayGoals : result.homeGoals;
  const score = `${result.homeGoals}:${result.awayGoals}`;
  const us_ = `${ug}:${og}`;
  const outcome = ug > og ? 'win' : ug < og ? 'loss' : 'draw';

  if (result.walkover) {
    const lostByUser = (result.walkover === 'home') !== (userSide === 'home');
    return {
      attendance: 0,
      headline: lostByUser
        ? `Walkower! ${user.nick} bez młodzieżowca w składzie, trzy punkty dla rywala`
        : `${user.nick} ${vb(user.nick, 'wygrywa')} walkowerem, rywal nie wystawił młodzieżowca`,
      narrative: [
        lostByUser
          ? 'Mecz nie odbył się zgodnie z planem: w kadrze zabrakło zdrowego polskiego młodzieżowca do 21 lat. Komisja przyznała walkower 0:3.'
          : 'Rywal nie był w stanie wystawić młodzieżowca. Komisja przyznała walkower 3:0.',
      ],
      coachQuote: lostByUser ? 'Nie mam kim grać. To nie jest pytanie do mnie, tylko do dyrektora sportowego.' : 'Trzy punkty to trzy punkty, choć wolałbym je wywalczyć na boisku.',
      boardReaction: lostByUser ? 'Zarząd jest wściekły. Taki błąd nie może się powtórzyć.' : 'Zarząd przyjmuje punkty bez komentarza.',
      fansReaction: lostByUser ? 'Kibice nie wierzą w to, co się stało.' : 'Kibice wolą zwycięstwa na boisku.',
    };
  }

  const goals = result.events.filter((e) => e.type === 'goal');
  const userGoals = goals.filter((e) => e.side === userSide);
  const p = (id?: string) => (id ? ctx.players.get(id) : undefined);

  // --- Headline ---------------------------------------------------------
  const tally = new Map<string, number>();
  for (const g of userGoals) tally.set(g.playerId, (tally.get(g.playerId) ?? 0) + 1);
  const hatTrick = [...tally.entries()].find(([, n]) => n >= 3);
  const lastGoal = goals[goals.length - 1];
  const lateDecider =
    lastGoal && lastGoal.minute >= 85 && lastGoal.side === userSide && (outcome === 'win' ? ug - og === 1 : outcome === 'draw');
  const youthScorer = userGoals.map((g) => p(g.playerId)).find((pl) => pl && pl.homegrown && pl.age <= 21);
  const trailed = wasTrailing(goals, userSide);

  let headline: string;
  if (hatTrick) headline = rng.pick([`Hat-trick! ${surname(p(hatTrick[0]))} trafia trzy razy, ${user.nick} ${vb(user.nick, 'wygrywa')} ${us_}`, `Trzy gole i hat-trick: ${surname(p(hatTrick[0]))} rozbija rywala`]);
  else if (lateDecider && outcome === 'win') headline = rng.pick([`Zwycięstwo w ostatniej chwili, bohater: ${surname(p(lastGoal.playerId))}`, `${surname(p(lastGoal.playerId))} w ${lastGoal.minute > 90 ? 'doliczonym czasie' : 'końcówce'} daje trzy punkty`]);
  else if (lateDecider && outcome === 'draw') headline = `${surname(p(lastGoal.playerId))} ratuje punkt w ${lastGoal.minute > 90 ? 'doliczonym czasie' : 'końcówce'}`;
  else if (youthScorer && outcome !== 'loss') headline = rng.pick([`Wychowanek ${youthScorer.lastName} ${outcome === 'win' ? 'daje zwycięstwo' : 'ratuje remis'}`, `Młodzież gra! ${youthScorer.lastName} trafia, ${user.nick} ${vb(user.nick, outcome === 'win' ? 'wygrywa' : 'remisuje')}`]);
  else if (outcome === 'win' && trailed) headline = rng.pick([`Odwrócone losy meczu, ${user.nick} ${vb(user.nick, 'wygrywa')} ${us_}`, `Odrobione straty! ${user.nick} ${vb(user.nick, 'wygrywa')} ${us_}`]);
  else if (outcome === 'win' && ug - og >= 3) headline = rng.pick([`Pogrom! ${user.nick} ${vb(user.nick, 'wygrywa')} ${us_}`, `Koncert gry, ${user.nick} ${vb(user.nick, 'rozbija')} rywala ${us_}`]);
  else if (outcome === 'win' && ctx.oppPos > 0 && ctx.oppPos + 6 <= ctx.userPos) headline = `Sensacja! ${user.nick} ${vb(user.nick, 'ogrywa')} faworyta ${us_}`;
  else if (outcome === 'win') headline = rng.pick([`${user.nick} ${vb(user.nick, 'pokonuje')} rywala ${us_}`, `Trzy punkty zostają w klubie: ${user.nick} – ${opp.nick} ${score}`, `${user.nick} ${vb(user.nick, 'wygrywa')}, ${opp.nick} ${vb(opp.nick, 'wraca')} z niczym`]);
  else if (outcome === 'draw' && ug === 0) headline = rng.pick([`Bez bramek: ${home.nick} – ${away.nick} 0:0`, `Bezbramkowy remis, ${user.nick} i ${opp.nick} dzielą się punktami`]);
  else if (outcome === 'draw') headline = rng.pick([`Podział punktów, ${score}`, `${user.nick} i ${opp.nick} bez rozstrzygnięcia`]);
  else if (ctx.userLosingStreak >= 2) headline = `Kryzys się pogłębia: ${ctx.userLosingStreak + 1}. porażka z rzędu`;
  else if (og - ug >= 3) headline = rng.pick([`Kompromitacja! ${user.nick} ${vb(user.nick, 'przegrywa')} ${us_}`, `Lanie! ${home.nick} – ${away.nick} ${score}`]);
  else headline = rng.pick([`Zimny prysznic, ${user.nick} ${vb(user.nick, 'przegrywa')} ${us_}`, `${user.nick} bez punktów, ${opp.nick} ${vb(opp.nick, 'wygrywa')} ${og}:${ug}`]);

  // --- Narrative ---------------------------------------------------------
  const sideWord = (s: 'home' | 'away', nom = true) => (s === 'home' ? (nom ? 'gospodarze' : 'gospodarzy') : nom ? 'goście' : 'gości');
  const narrative: string[] = [];
  narrative.push(
    `${home.name} – ${away.name}. Na trybunach ${ctx.attendance.toLocaleString('pl-PL')} widzów. ` +
      rng.pick([
        'Od pierwszego gwizdka widać, że żadna ze stron nie zamierza oddać pola.',
        'Początek jest ostrożny, obie drużyny długo badają się nawzajem.',
        'Tempo od początku jest wysokie, a pierwsze minuty należą do walki w środku pola.',
      ]),
  );
  const half = (from: number, to: number) => result.events.filter((e) => e.minute > from && e.minute <= to && e.type !== 'sub');
  const describe = (e: MatchEvent): string | null => {
    const who = p(e.playerId);
    if (e.type === 'goal') {
      const a = e.assistId ? `, asysta: ${name(p(e.assistId))}` : '';
      return rng.pick([
        `${e.minute}. minuta: ${name(who)} trafia dla ${sideWord(e.side, false)}${a}.`,
        `W ${e.minute}. minucie ${name(who)} pokonuje bramkarza${a}.`,
        `${e.minute}. minuta i gol! Strzela ${name(who)}${a}.`,
      ]);
    }
    if (e.type === 'red') return `${e.minute}. minuta: czerwona kartka, z boiska schodzi ${name(who)} i ${sideWord(e.side)} grają w osłabieniu.`;
    if (e.type === 'injury') return `${e.minute}. minuta: ${name(who)} doznaje urazu.`;
    return null;
  };
  const first = half(0, 45).map(describe).filter(Boolean) as string[];
  const htH = goals.filter((g) => g.minute <= 45 && g.side === 'home').length;
  const htA = goals.filter((g) => g.minute <= 45 && g.side === 'away').length;
  narrative.push(first.length ? `${first.join(' ')} Do przerwy ${htH}:${htA}.` : `Pierwsza połowa bez bramek, do przerwy 0:0.`);
  const second = half(45, 120).map(describe).filter(Boolean) as string[];
  const subs = result.events.filter((e) => e.type === 'sub' && e.side === userSide);
  if (second.length) narrative.push(`Po przerwie: ${second.join(' ')}`);
  else narrative.push(rng.pick(['Druga połowa nie przynosi już zmian na tablicy wyników.', 'Po przerwie obie drużyny próbują, ale wynik się nie zmienia.']));
  if (subs.length) {
    const sub = subs[0];
    narrative.push(`Trener reaguje zmianami. W ${sub.minute}. minucie wchodzi ${name(p(sub.otherId))}, schodzi ${name(p(sub.playerId))}.`);
  }
  const us = userSide === 'home' ? result.homeStats : result.awayStats;
  const os = userSide === 'home' ? result.awayStats : result.homeStats;
  let closing = `Końcowy wynik ${score}. Posiadanie ${result.homeStats.possession}% do ${result.awayStats.possession}%, strzały ${result.homeStats.shots}:${result.awayStats.shots}.`;
  if (outcome === 'loss' && us.xg > os.xg + 0.5) closing += ` Statystyki pokazują, że wynik krzywdzi ${sideWord(userSide, false)} (xG ${fmt(us.xg)} do ${fmt(os.xg)}).`;
  if (outcome === 'win' && os.xg > us.xg + 0.5) closing += ` Rywal stworzył więcej sytuacji (xG ${fmt(os.xg)} do ${fmt(us.xg)}), ale zabrakło mu skuteczności.`;
  narrative.push(closing);

  // --- Coach ---------------------------------------------------------------
  const phil = ctx.coach?.philosophy ?? 'pressing';
  const lines: Record<string, { win: string[]; loss: string[] }> = {
    pressing: { win: ['Pressing działał od pierwszej minuty, rywal nie miał czasu na myślenie.', 'Odbieraliśmy piłkę wysoko i to zrobiło różnicę.'], loss: ['Zabrakło nam nóg do pressingu, w drugiej połowie byliśmy za wolni.', 'Rywal łatwo wychodził spod naszego pressingu.'] },
    possession: { win: ['Kontrolowaliśmy piłkę i cierpliwie szukaliśmy luk.', 'Gra podaniem wyglądała tak, jak chcę.'], loss: ['Mieliśmy piłkę, ale za mało z niej wynikało.', 'Za dużo podań do tyłu, za mało odwagi.'] },
    counter: { win: ['Czekaliśmy na swoje momenty i zabójczo je wykorzystaliśmy.', 'Kontry były szybkie i konkretne.'], loss: ['Nie mieliśmy z czego kontrować, rywal dobrze się zabezpieczył.', 'Kiedy musimy atakować pozycyjnie, brakuje nam pomysłu.'] },
    direct: { win: ['Prosto i skutecznie, w pojedynkach byliśmy mocniejsi.', 'Wygraliśmy walkę w powietrzu i o drugą piłkę.'], loss: ['Przegraliśmy za dużo pojedynków.', 'Długie piłki nie dochodziły do napastników.'] },
    wings: { win: ['Skrzydła zrobiły różnicę, rywal nie radził sobie na bokach.', 'Atakowaliśmy szeroko i to przyniosło gole.'], loss: ['Na skrzydłach nic nie szło, za mało dryblingu.', 'Rywal zamknął boki, a my nie mieliśmy planu B.'] },
    lowblock: { win: ['Blok wytrzymał, a z przodu wystarczyło raz uderzyć.', 'Dyscyplina w obronie wygrała ten mecz.'], loss: ['Raz pękliśmy w obronie i to wystarczyło.', 'Broniliśmy się dobrze, ale z przodu zabrakło jakości.'] },
  };
  let coachQuote: string;
  if (outcome === 'win') coachQuote = rng.pick(lines[phil].win);
  else if (outcome === 'loss') coachQuote = rng.pick(lines[phil].loss);
  else coachQuote = rng.pick(['Punkt szanujemy, ale stać nas na więcej.', 'Remis jest sprawiedliwy, obie drużyny miały swoje momenty.', 'Zabrakło ostatniego podania, żeby wygrać.']);
  if (ctx.weakestSlot && (outcome !== 'win' || rng.chance(0.3)) && rng.chance(0.6)) {
    coachQuote += ` ${rng.pick(['Szczerze? Na pozycji', 'Powiem wprost: na pozycji'])} ${POSITION_LABEL[ctx.weakestSlot]} potrzebujemy wzmocnienia.`;
  }
  if (ctx.coachTrust < 30 && outcome === 'loss') coachQuote += ' Pracuję z tym, co dostałem.';

  const boardReaction =
    outcome === 'win'
      ? rng.pick(['Zarząd jest zadowolony.', 'Prezes gratuluje zwycięstwa.'])
      : outcome === 'draw'
        ? 'Zarząd przyjmuje remis bez emocji.'
        : ctx.userLosingStreak >= 2
          ? 'Zarząd zaczyna zadawać niewygodne pytania.'
          : 'Zarząd oczekuje szybkiej reakcji.';
  const topScorer = userGoals.length ? p(userGoals[0].playerId) : undefined;
  const fansReaction =
    outcome === 'win'
      ? topScorer
        ? `Kibice skandują: „${topScorer.lastName}!”`
        : 'Kibice świętują z piłkarzami.'
      : outcome === 'draw'
        ? 'Kibice wychodzą ze stadionu z mieszanymi uczuciami.'
        : og - ug >= 3
          ? 'Po końcowym gwizdku słychać gwizdy.'
          : 'Kibice są rozczarowani, ale wspierają drużynę.';

  return { headline, attendance: ctx.attendance, narrative, coachQuote, boardReaction, fansReaction };
}

function fmt(v: number) {
  return v.toFixed(1).replace('.', ',');
}

function wasTrailing(goals: MatchEvent[], side: 'home' | 'away'): boolean {
  let diff = 0;
  for (const g of goals) {
    diff += g.side === side ? 1 : -1;
    if (diff < 0) return true;
  }
  return false;
}

/** Position in the XI with the lowest rating relative to the team. */
export function weakestPosition(xi: { player: Player; slot: Position }[]): Position | undefined {
  if (!xi.length) return undefined;
  let worst: { slot: Position; r: number } | undefined;
  for (const x of xi) {
    const r = slotRating(x.player, x.slot);
    if (!worst || r < worst.r) worst = { slot: x.slot, r };
  }
  return worst?.slot;
}
