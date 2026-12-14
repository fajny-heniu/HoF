import { useState } from 'react';
import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { fitFor, overall, stars } from '../engine/ratings';
import { isYouthEligible } from '../engine/match';
import { formatMoney } from '../engine/economy';
import { POSITION_LABEL, type Player, type Position } from '../engine/types';
import { Card, Pill, Stars, fitTone } from './common';

const ORDER: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'W', 'ST'];
type Filter = 'all' | 'expiring' | 'youth' | 'out';

export function Squad() {
  const { game, open } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  if (!game) return null;
  const club = userClub(game);
  const coach = clubCoach(game, club.id);
  let squad = squadOf(game, club.id);
  if (filter === 'expiring') squad = squad.filter((p) => p.contract.endsSeason <= game.seasonYear);
  if (filter === 'youth') squad = squad.filter(isYouthEligible);
  if (filter === 'out') squad = squad.filter((p) => p.injuryWeeks > 0 || p.suspended > 0);
  squad.sort((a, b) => ORDER.indexOf(a.position) - ORDER.indexOf(b.position) || overall(b) - overall(a));
  const fit = (p: Player) => (coach ? fitFor(p, coach.philosophy) : 50);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {(
          [
            ['all', 'Wszyscy'],
            ['expiring', 'Kończące się umowy'],
            ['youth', 'Młodzieżowcy'],
            ['out', 'Niedostępni'],
          ] as [Filter, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${filter === id ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mb-2 text-xs text-slate-500">Kolorowa etykieta to dopasowanie do stylu trenera (0–100).</p>
      <div className="space-y-1.5">
        {squad.map((p) => {
          const f = fit(p);
          return (
            <Card key={p.id} onClick={() => open({ kind: 'player', id: p.id })} className="!p-3">
              <div className="flex items-center gap-3">
                <div className="w-9 text-center text-xs font-semibold text-slate-400">{POSITION_LABEL[p.position]}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">
                    {p.firstName[0]}. {p.lastName}{' '}
                    {p.injuryWeeks > 0 && <span title="kontuzja">🩹</span>}
                    {p.suspended > 0 && <span title="zawieszenie">🟥</span>}
                    {isYouthEligible(p) && <Pill tone="blue">MŁ</Pill>}
                  </div>
                  <div className="text-xs text-slate-400">
                    {p.age} l. · {formatMoney(p.contract.wage)}/mies. · do {p.contract.endsSeason + 1}
                    {p.stats.apps > 0 && ` · ${p.stats.apps} m., ${p.stats.goals} g.`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs">
                    <Stars value={stars(overall(p))} />
                  </div>
                  <Pill tone={fitTone(f)}>fit {f}</Pill>
                </div>
              </div>
            </Card>
          );
        })}
        {squad.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Brak piłkarzy w tej grupie.</p>}
      </div>
    </div>
  );
}
