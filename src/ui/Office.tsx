import { useStore, exportSave, copySave } from '../store';
import { computeTable, positionOf } from '../engine/table';
import { nextUserFixture, userClub } from '../engine/season';
import { SUMMER_DEADLINE_WEEK, WINTER_DEADLINE_WEEK, formatWeekDate, isTransferWindow } from '../engine/schedule';
import { Button, ClubBadge, ConfirmButton, Meter, Paper, PaperTitle, Tag, num } from './common';
import type { InboxCategory, InboxMessage } from '../engine/types';

const TAG: Record<InboxCategory, { label: string; tone: 'grey' | 'green' | 'brass' | 'red' | 'navy' }> = {
  zarzad: { label: 'Zarząd', tone: 'brass' },
  trener: { label: 'Trener', tone: 'grey' },
  mecz: { label: 'Mecz', tone: 'green' },
  kadra: { label: 'Kadra', tone: 'red' },
  media: { label: 'Media', tone: 'navy' },
  system: { label: 'Klub', tone: 'grey' },
};

export function Office() {
  const { game, open, quit } = useStore();
  if (!game) return null;
  const club = userClub(game);
  const table = computeTable(game.clubs.map((c) => c.id), game.fixtures);
  const pos = positionOf(table, club.id);
  const next = nextUserFixture(game);
  const opp = next ? game.clubs.find((c) => c.id === (next.homeId === club.id ? next.awayId : next.homeId)) : undefined;
  const summary = game.seasonSummary;
  const player = (id?: string) => game.players.find((p) => p.id === id);
  const openMsg = (m: InboxMessage) => (m.fixtureId ? open({ kind: 'report', fixtureId: m.fixtureId }) : open({ kind: 'message', id: m.id }));
  const note = game.inbox.find((m) => m.category === 'zarzad');
  const myRow = table.findIndex((r) => r.clubId === club.id);
  const from = Math.max(0, Math.min(table.length - 5, myRow - 2));
  const snippet = table.slice(from, from + 5);
  const windowOpen = isTransferWindow(game.week);
  const windowWeeks = windowOpen
    ? (game.week <= SUMMER_DEADLINE_WEEK ? SUMMER_DEADLINE_WEEK : WINTER_DEADLINE_WEEK) - game.week
    : game.week < 31
      ? 31 - game.week
      : 52 - game.week + 1;
  const oppRow = opp ? table.find((r) => r.clubId === opp.id) : undefined;
  const myForm = table[myRow]?.form ?? [];

  return (
    <div className="space-y-5">
      {game.sacked && (
        <Paper className="border-l-4 border-red">
          <PaperTitle>Zostałeś zwolniony</PaperTitle>
          <p className="m-0 text-sm text-muted">Zarząd stracił cierpliwość. W kolejnych etapach gry zwolnienie otworzy drogę do innych klubów.</p>
          <Button variant="danger" className="mt-3" onClick={() => void quit()}>
            Zacznij od nowa
          </Button>
        </Paper>
      )}
      {summary && (
        <Paper>
          <div className="lbl text-green">Koniec sezonu</div>
          <div className="mt-1 font-serif text-3xl font-bold">{summary.finalPosition}. miejsce</div>
          <p className="mt-1 text-sm text-muted">{summary.verdict}</p>
          <ul className="mt-3 space-y-1 p-0 text-sm">
            {game.objectives.map((o, i) => (
              <li key={o.kind} className="list-none">
                <span className={`font-mono ${summary.objectivesMet[i] ? 'text-green' : 'text-red'}`}>{summary.objectivesMet[i] ? '✓' : '✗'}</span> {o.text}
              </li>
            ))}
          </ul>
          <div className="mt-3 font-mono text-sm text-muted">
            {summary.topScorer && (
              <div>
                Najlepszy strzelec: {player(summary.topScorer.playerId)?.lastName} ({summary.topScorer.goals})
              </div>
            )}
            {summary.bestRated && (
              <div>
                Najwyższa średnia ocen: {player(summary.bestRated.playerId)?.lastName} ({num(summary.bestRated.rating, 2)})
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-muted">Kolejne sezony, transfery i przedłużenia pojawią się w następnych etapach.</p>
        </Paper>
      )}

      <div className="grid gap-5 sm:grid-cols-[1.45fr_1fr] xl:grid-cols-[1.35fr_1fr_0.85fr]">
        <Paper className="min-w-0">
          <PaperTitle aside={`${game.inbox.filter((m) => !m.read).length} nowych`}>Sprawy na dziś</PaperTitle>
          <div className="max-h-[70vh] overflow-y-auto">
            {game.inbox.slice(0, 40).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openMsg(m)}
                className={`flex w-full gap-3 border-t border-rule py-3 text-left ${m.read ? 'opacity-60' : ''}`}
              >
                <span className="w-16 shrink-0">
                  <Tag tone={TAG[m.category].tone}>{TAG[m.category].label}</Tag>
                </span>
                <span className="min-w-0 flex-1">
                  <b className={m.read ? 'font-medium' : 'font-semibold'}>{m.title}</b>
                  <span className="mt-0.5 line-clamp-1 text-sm text-muted">{m.body}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-muted">tydz. {m.week}</span>
              </button>
            ))}
          </div>
        </Paper>

        <div className="flex min-w-0 flex-col gap-5">
          {next && opp && (
            <Paper>
              <div className="lbl text-muted">
                Następny mecz · {next.round}. kolejka · {formatWeekDate(game.seasonYear, next.week)}
                {next.week === game.week && <span className="text-green"> · w tym tygodniu</span>}
              </div>
              <div className="my-3 flex items-center justify-around gap-2">
                <div className="w-28 text-center">
                  <div className="flex justify-center">
                    <ClubBadge club={next.homeId === club.id ? club : opp} size={38} />
                  </div>
                  <div className="mt-1 font-serif font-bold leading-tight">{(next.homeId === club.id ? club : opp).nick}</div>
                </div>
                <div className="font-serif text-xl text-muted">vs</div>
                <div className="w-28 text-center">
                  <div className="flex justify-center">
                    <ClubBadge club={next.homeId === club.id ? opp : club} size={38} />
                  </div>
                  <div className="mt-1 font-serif font-bold leading-tight">{(next.homeId === club.id ? opp : club).nick}</div>
                </div>
              </div>
              <div className="flex justify-between border-t border-rule pt-2 text-[13px] text-muted">
                <span>
                  {next.homeId === club.id ? 'Dom' : 'Wyjazd'} · {pos}. miejsce
                </span>
                <span className="font-mono">{myForm.join(' ') || '–'}</span>
                <span>rywal: {oppRow ? positionOf(table, opp.id) : '–'}.</span>
              </div>
            </Paper>
          )}
          <Paper className="flex-1">
            <PaperTitle>Tabela Ekstraligi</PaperTitle>
            <div className="grid grid-cols-[24px_1fr_32px_36px] gap-x-2 gap-y-2 font-mono text-[13px]">
              {snippet.map((r) => {
                const i = table.indexOf(r);
                const me = r.clubId === club.id;
                const c = game.clubs.find((x) => x.id === r.clubId)!;
                return [
                  <span key={`${r.clubId}a`} className={me ? 'font-medium text-green' : 'text-muted'}>
                    {i + 1}
                  </span>,
                  <span key={`${r.clubId}b`} className={`truncate ${me ? 'font-medium text-green' : ''}`}>
                    {c.name}
                  </span>,
                  <span key={`${r.clubId}c`} className="text-right">
                    {r.played}
                  </span>,
                  <span key={`${r.clubId}d`} className={`text-right ${me ? 'font-medium' : ''}`}>
                    {r.points}
                  </span>,
                ];
              })}
            </div>
            <div className="mt-3 text-[13px] text-muted">
              Cel zarządu: <b className="text-ink">{game.objectives[0]?.text.toLowerCase()}</b>
            </div>
          </Paper>
        </div>

        <div className="flex min-w-0 flex-col gap-5 sm:col-span-2 sm:grid sm:grid-cols-2 xl:col-span-1 xl:flex">
          {note && (
            <button
              type="button"
              onClick={() => openMsg(note)}
              className="relative -rotate-1 rounded-sm bg-paper2 px-5 pb-5 pt-6 text-left text-ink shadow-[0_10px_24px_rgba(0,0,0,.35)]"
            >
              <span className="absolute -top-2 left-1/2 h-4 w-4 rounded-full bg-red shadow" />
              <span className="lbl block text-muted">Notatka od prezesa</span>
              <span className="mt-2 block whitespace-pre-line font-mono text-sm leading-relaxed">{note.body}</span>
            </button>
          )}
          <Paper>
            <div className="lbl text-muted">{windowOpen ? 'Okno transferowe otwarte' : 'Okno transferowe'}</div>
            <div className="mt-1 font-serif text-4xl font-bold">{windowWeeks} tyg.</div>
            <div className="text-[13px] text-muted">{windowOpen ? 'do zamknięcia (deadline day)' : 'do otwarcia'}</div>
            <div className="mt-3 flex flex-col gap-3 border-t border-rule pt-3">
              <Meter label="Kibice" value={game.fanMood} />
              <Meter label="Zaufanie trenera" value={game.coachTrust} />
            </div>
          </Paper>
          <Paper>
            <div className="lbl text-muted">Zapis gry</div>
            <p className="mb-2 mt-1 text-xs text-muted">Gra zapisuje się sama w tej przeglądarce. Kopia na wszelki wypadek:</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="paper" className="flex-1 text-sm" onClick={() => exportSave(game)}>
                Pobierz
              </Button>
              <Button variant="paper" className="flex-1 text-sm" onClick={() => void copySave(game)}>
                Kopiuj
              </Button>
            </div>
            <ConfirmButton className="mt-2 w-full text-sm" question="Usunąć zapis i zacząć od nowa?" onConfirm={() => void quit()}>
              Nowa gra
            </ConfirmButton>
          </Paper>
        </div>
      </div>
    </div>
  );
}
