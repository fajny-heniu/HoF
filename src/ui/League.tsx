import { useState } from 'react';
import { useStore } from '../store';
import { computeTable } from '../engine/table';
import { roundOfWeek } from '../engine/season';
import { formatWeekDate } from '../engine/schedule';
import type { Fixture } from '../engine/types';
import { ClubBadge, Paper } from './common';

type View = 'tabela' | 'terminarz' | 'kolejka';

export function League() {
  const { game, open } = useStore();
  const lastPlayed = game ? Math.max(1, ...game.fixtures.filter((f) => f.result).map((f) => f.round)) : 1;
  const [view, setView] = useState<View>('tabela');
  const [round, setRound] = useState(lastPlayed);
  if (!game) return null;
  const club = (id: string) => game.clubs.find((c) => c.id === id)!;
  const table = computeTable(game.clubs.map((c) => c.id), game.fixtures);
  const me = game.userClubId;

  const fixtureRow = (f: Fixture, label?: string) => {
    const h = club(f.homeId);
    const a = club(f.awayId);
    const mine = f.homeId === me || f.awayId === me;
    const clickable = !!f.result?.report;
    return (
      <button
        key={f.id}
        type="button"
        disabled={!clickable}
        onClick={() => clickable && open({ kind: 'report', fixtureId: f.id })}
        className={`block w-full border-t border-rule px-3 py-2.5 text-left first:border-t-0 ${mine ? 'bg-paper2' : ''}`}
      >
        {label && <div className="font-mono text-[11px] text-muted">{label}</div>}
        <div className="flex items-center gap-2 text-sm">
          <span className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
            <span className="truncate">{h.name}</span>
            <ClubBadge club={h} size={18} />
          </span>
          <span className="w-14 text-center font-serif text-lg font-bold tabular-nums">{f.result ? `${f.result.homeGoals}:${f.result.awayGoals}` : '–'}</span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <ClubBadge club={a} size={18} />
            <span className="truncate">{a.name}</span>
          </span>
        </div>
        {f.result?.walkover && <div className="text-center text-xs text-red">walkower</div>}
        {clickable && <div className="text-center text-[11px] text-brassdk">raport meczowy ›</div>}
      </button>
    );
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-3 flex gap-2">
        {(['tabela', 'terminarz', 'kolejka'] as View[]).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`min-h-10 rounded px-4 text-sm capitalize ${view === v ? 'bg-brass font-semibold text-felt' : 'border border-line text-cream'}`}
          >
            {v}
          </button>
        ))}
      </div>

      {view === 'tabela' && (
        <Paper className="!p-0">
          <table className="w-full border-collapse font-mono text-sm">
            <thead>
              <tr className="lbl text-muted">
                <th className="py-2 pl-3 text-left font-semibold">#</th>
                <th className="text-left font-semibold">Klub</th>
                <th className="font-semibold">M</th>
                <th className="hidden font-semibold sm:table-cell">Z-R-P</th>
                <th className="hidden font-semibold sm:table-cell">Bramki</th>
                <th className="font-semibold">+/−</th>
                <th className="pr-3 font-semibold">Pkt</th>
              </tr>
            </thead>
            <tbody>
              {table.map((r, i) => {
                const c = club(r.clubId);
                const zone = i >= 14 ? 'border-l-red' : i === 13 ? 'border-l-brass' : i < 3 ? 'border-l-green' : 'border-l-transparent';
                const mine = r.clubId === me;
                return (
                  <tr key={r.clubId} className={`border-t border-rule ${mine ? 'bg-paper2 font-medium text-green' : ''}`}>
                    <td className={`border-l-4 py-2 pl-2 ${zone}`}>{i + 1}</td>
                    <td className="font-sans">
                      <span className="flex items-center gap-2">
                        <ClubBadge club={c} size={18} />
                        <span className="truncate">{c.name}</span>
                      </span>
                    </td>
                    <td className="text-center">{r.played}</td>
                    <td className="hidden text-center sm:table-cell">
                      {r.won}-{r.drawn}-{r.lost}
                    </td>
                    <td className="hidden text-center sm:table-cell">
                      {r.goalsFor}:{r.goalsAgainst}
                    </td>
                    <td className="text-center">{r.goalsFor - r.goalsAgainst}</td>
                    <td className="pr-3 text-center font-semibold">{r.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="border-t border-rule px-3 py-2 font-sans text-[11px] text-muted">Zielone: podium · złote: baraż · czerwone: spadek</div>
        </Paper>
      )}

      {view === 'terminarz' && (
        <Paper className="!p-0">
          {game.fixtures
            .filter((f) => f.homeId === me || f.awayId === me)
            .sort((a, b) => a.round - b.round)
            .map((f) => fixtureRow(f, `${f.round}. kolejka · ${formatWeekDate(game.seasonYear, f.week)}`))}
        </Paper>
      )}

      {view === 'kolejka' && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className="min-h-10 rounded border border-line px-4" onClick={() => setRound(Math.max(1, round - 1))} aria-label="Poprzednia kolejka">
              ‹
            </button>
            <div className="font-serif text-lg text-paper">
              {round}. kolejka {roundOfWeek(game.week) === round ? '(w tym tygodniu)' : ''}
            </div>
            <button type="button" className="min-h-10 rounded border border-line px-4" onClick={() => setRound(Math.min(30, round + 1))} aria-label="Następna kolejka">
              ›
            </button>
          </div>
          <Paper className="!p-0">{game.fixtures.filter((f) => f.round === round).map((f) => fixtureRow(f))}</Paper>
        </div>
      )}
    </div>
  );
}
