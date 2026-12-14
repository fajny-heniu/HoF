import { useStore, exportSave, copySave } from '../store';
import { computeTable, positionOf } from '../engine/table';
import { clubCoach, nextUserFixture, userClub } from '../engine/season';
import { formatWeekDate } from '../engine/schedule';
import { Button, Card, ClubBadge, ConfirmButton, Meter, Pill, SectionTitle } from './common';
import type { InboxCategory } from '../engine/types';

const CATEGORY_ICON: Record<InboxCategory, string> = { zarzad: '🏛️', trener: '📋', mecz: '⚽', kadra: '🩺', media: '📰', system: '⚙️' };

export function Office() {
  const { game, open, quit } = useStore();
  if (!game) return null;
  const club = userClub(game);
  const table = computeTable(game.clubs.map((c) => c.id), game.fixtures);
  const pos = positionOf(table, club.id);
  const next = nextUserFixture(game);
  const opp = next ? game.clubs.find((c) => c.id === (next.homeId === club.id ? next.awayId : next.homeId)) : undefined;
  const coach = clubCoach(game, club.id);
  const summary = game.seasonSummary;
  const player = (id?: string) => game.players.find((p) => p.id === id);

  return (
    <div>
      {game.sacked && (
        <Card className="mb-3 border-rose-700">
          <div className="text-lg font-semibold">Zostałeś zwolniony</div>
          <p className="mt-1 text-sm text-slate-300">Zarząd stracił cierpliwość. W kolejnych etapach gry zwolnienie otworzy drogę do innych klubów.</p>
          <Button className="mt-3 w-full" variant="secondary" onClick={() => void quit()}>
            Zacznij od nowa
          </Button>
        </Card>
      )}
      {summary && (
        <Card className="mb-3 border-emerald-700">
          <div className="text-xs uppercase tracking-wider text-emerald-400">Koniec sezonu</div>
          <div className="mt-1 text-2xl font-bold">{summary.finalPosition}. miejsce</div>
          <p className="mt-1 text-sm text-slate-300">{summary.verdict}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {game.objectives.map((o, i) => (
              <li key={o.kind}>
                {summary.objectivesMet[i] ? '✅' : '❌'} {o.text}
              </li>
            ))}
          </ul>
          <div className="mt-3 text-sm text-slate-400">
            {summary.topScorer && (
              <div>
                Król strzelców klubu: {player(summary.topScorer.playerId)?.lastName} ({summary.topScorer.goals} goli)
              </div>
            )}
            {summary.bestRated && (
              <div>
                Najlepiej oceniany: {player(summary.bestRated.playerId)?.lastName} ({summary.bestRated.rating.toFixed(2).replace('.', ',')})
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">Kolejne sezony, transfery i przedłużenia pojawią się w następnych etapach.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => exportSave(game)}>
              Zapisz do pliku
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => void copySave(game)}>
              Kopiuj zapis
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => void quit()}>
              Nowa gra
            </Button>
          </div>
        </Card>
      )}

      {next && opp && (
        <Card>
          <div className="text-xs text-slate-400">
            Następny mecz · {next.round}. kolejka · {formatWeekDate(game.seasonYear, next.week)}
            {next.week === game.week ? <Pill tone="green">w tym tygodniu</Pill> : null}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <ClubBadge club={opp} size={34} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{opp.name}</div>
              <div className="text-xs text-slate-400">
                {next.homeId === club.id ? 'u siebie' : 'na wyjeździe'} · rywal na {positionOf(table, opp.id)}. miejscu
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="mt-3">
        <div className="flex gap-4">
          <Meter label="Zarząd" value={game.boardTrust} />
          <Meter label="Kibice" value={game.fanMood} />
          <Meter label="Trener" value={game.coachTrust} />
        </div>
        <div className="mt-3 text-xs text-slate-400">
          Tabela: <b className="text-slate-200">{pos}.</b> miejsce (cel: najwyżej {club.targetPosition}.) · trener {coach?.lastName ?? 'brak'}
        </div>
      </Card>

      <SectionTitle>Skrzynka</SectionTitle>
      <div className="space-y-2">
        {game.inbox.slice(0, 40).map((m) => (
          <Card
            key={m.id}
            onClick={() => (m.fixtureId ? open({ kind: 'report', fixtureId: m.fixtureId }) : open({ kind: 'message', id: m.id }))}
            className={m.read ? 'opacity-70' : ''}
          >
            <div className="flex gap-3">
              <div className="text-xl">{CATEGORY_ICON[m.category]}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="truncate">{m.from}</span>
                  <span className="ml-auto shrink-0">tydz. {m.week}</span>
                </div>
                <div className={`mt-0.5 ${m.read ? '' : 'font-semibold'}`}>{m.title}</div>
                <div className="mt-0.5 line-clamp-2 text-sm text-slate-400">{m.body}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <SectionTitle>Cele sezonu</SectionTitle>
      <Card>
        <ul className="space-y-1 text-sm">
          {game.objectives.map((o) => (
            <li key={o.kind}>
              • {o.text} <span className="text-slate-500">({Math.round(o.weight * 100)}%)</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1 text-sm" onClick={() => exportSave(game)}>
            Pobierz zapis
          </Button>
          <Button variant="secondary" className="flex-1 text-sm" onClick={() => void copySave(game)}>
            Kopiuj zapis
          </Button>
          <ConfirmButton className="flex-1 text-sm" question="Usunąć zapis i zacząć od nowa?" onConfirm={() => void quit()}>
            Nowa gra
          </ConfirmButton>
        </div>
      </Card>
    </div>
  );
}
