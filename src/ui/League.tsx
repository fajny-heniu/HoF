import { useState } from 'react';
import { useStore } from '../store';
import { computeTable } from '../engine/table';
import { roundOfWeek } from '../engine/season';
import { formatWeekDate } from '../engine/schedule';
import type { Fixture } from '../engine/types';
import { Card, ClubBadge } from './common';

type View = 'tabela' | 'terminarz' | 'kolejka';

export function League() {
  const { game, open } = useStore();
  const [view, setView] = useState<View>('tabela');
  const lastPlayed = game ? Math.max(1, ...game.fixtures.filter((f) => f.result).map((f) => f.round)) : 1;
  const [round, setRound] = useState(lastPlayed);
  if (!game) return null;
  const club = (id: string) => game.clubs.find((c) => c.id === id)!;
  const table = computeTable(game.clubs.map((c) => c.id), game.fixtures);
  const me = game.userClubId;

  const fixtureRow = (f: Fixture) => {
    const h = club(f.homeId);
    const a = club(f.awayId);
    const mine = f.homeId === me || f.awayId === me;
    return (
      <Card key={f.id} onClick={f.result?.report ? () => open({ kind: 'report', fixtureId: f.id }) : undefined} className={`!p-3 ${mine ? 'border-emerald-800' : ''}`}>
        <div className="flex items-center gap-2 text-sm">
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
            <span className="truncate">{h.nick}</span>
            <ClubBadge club={h} size={20} />
          </div>
          <div className="w-14 text-center font-semibold tabular-nums">{f.result ? `${f.result.homeGoals}:${f.result.awayGoals}` : '–'}</div>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <ClubBadge club={a} size={20} />
            <span className="truncate">{a.nick}</span>
          </div>
        </div>
        {f.result?.walkover && <div className="mt-1 text-center text-xs text-amber-400">walkower</div>}
      </Card>
    );
  };

  return (
    <div>
      <div className="mb-3 flex rounded-xl bg-slate-900 p-1">
        {(['tabela', 'terminarz', 'kolejka'] as View[]).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className={`flex-1 rounded-lg py-2 text-sm capitalize ${view === v ? 'bg-slate-700 font-semibold' : 'text-slate-400'}`}>
            {v}
          </button>
        ))}
      </div>

      {view === 'tabela' && (
        <div className="overflow-hidden rounded-2xl border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-xs text-slate-400">
              <tr>
                <th className="py-2 pl-3 text-left">#</th>
                <th className="text-left">Klub</th>
                <th>M</th>
                <th className="hidden sm:table-cell">Br.</th>
                <th>+/−</th>
                <th className="pr-3">Pkt</th>
              </tr>
            </thead>
            <tbody>
              {table.map((r, i) => {
                const c = club(r.clubId);
                const zone = i >= 14 ? 'border-l-rose-600' : i === 13 ? 'border-l-amber-500' : i < 3 ? 'border-l-emerald-500' : 'border-l-transparent';
                return (
                  <tr key={r.clubId} className={`border-t border-slate-800 ${r.clubId === me ? 'bg-emerald-950/60 font-semibold' : ''}`}>
                    <td className={`border-l-4 py-2 pl-2 tabular-nums ${zone}`}>{i + 1}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <ClubBadge club={c} size={18} />
                        <span className="truncate">{c.nick}</span>
                      </div>
                    </td>
                    <td className="text-center tabular-nums">{r.played}</td>
                    <td className="hidden text-center tabular-nums sm:table-cell">
                      {r.goalsFor}:{r.goalsAgainst}
                    </td>
                    <td className="text-center tabular-nums">{r.goalsFor - r.goalsAgainst}</td>
                    <td className="pr-3 text-center font-semibold tabular-nums">{r.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="bg-slate-900 px-3 py-2 text-[11px] text-slate-500">Zielone: podium · żółte: baraż · czerwone: spadek</div>
        </div>
      )}

      {view === 'terminarz' && (
        <div className="space-y-1.5">
          {game.fixtures
            .filter((f) => f.homeId === me || f.awayId === me)
            .sort((a, b) => a.round - b.round)
            .map((f) => (
              <div key={f.id}>
                <div className="px-1 pt-1 text-[11px] text-slate-500">
                  {f.round}. kolejka · {formatWeekDate(game.seasonYear, f.week)}
                </div>
                {fixtureRow(f)}
              </div>
            ))}
        </div>
      )}

      {view === 'kolejka' && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className="rounded-lg bg-slate-800 px-3 py-1" onClick={() => setRound(Math.max(1, round - 1))}>
              ‹
            </button>
            <div className="text-sm font-semibold">
              {round}. kolejka {roundOfWeek(game.week) === round ? '(w tym tygodniu)' : ''}
            </div>
            <button type="button" className="rounded-lg bg-slate-800 px-3 py-1" onClick={() => setRound(Math.min(30, round + 1))}>
              ›
            </button>
          </div>
          <div className="space-y-1.5">{game.fixtures.filter((f) => f.round === round).map(fixtureRow)}</div>
        </div>
      )}
    </div>
  );
}
