import { useState } from 'react';
import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { fitFor, overall, stars } from '../engine/ratings';
import { isYouthEligible } from '../engine/match';
import { formatMoney } from '../engine/economy';
import { POSITION_LABEL, type Player, type Position } from '../engine/types';
import { Paper, Stars, Tag, fitTone } from './common';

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
      <div className="mb-3 flex gap-2 overflow-x-auto">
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
            className={`min-h-10 shrink-0 rounded px-3 text-sm ${filter === id ? 'bg-brass font-semibold text-felt' : 'border border-line text-cream'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Paper className="!p-0">
        <div className="hidden grid-cols-[48px_1fr_56px_120px_96px_90px_64px] gap-3 border-b border-rule px-4 py-2 md:grid">
          {['Poz.', 'Piłkarz', 'Wiek', 'Pensja', 'Umowa do', 'Ocena', 'Fit'].map((h) => (
            <span key={h} className="lbl text-muted">
              {h}
            </span>
          ))}
        </div>
        {squad.map((p) => {
          const f = fit(p);
          const expiring = p.contract.endsSeason <= game.seasonYear;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open({ kind: 'player', id: p.id })}
              className="grid w-full grid-cols-[40px_1fr_auto] items-center gap-3 border-t border-rule px-4 py-2.5 text-left first:border-t-0 md:grid-cols-[48px_1fr_56px_120px_96px_90px_64px]"
            >
              <span className="font-mono text-xs font-medium text-muted">{POSITION_LABEL[p.position]}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {p.firstName} {p.lastName} {p.injuryWeeks > 0 && <Tag tone="red">uraz {p.injuryWeeks} tyg.</Tag>} {p.suspended > 0 && <Tag tone="red">kartka</Tag>}{' '}
                  {isYouthEligible(p) && <Tag tone="navy">MŁ</Tag>}
                </span>
                <span className="block font-mono text-xs text-muted md:hidden">
                  {p.age} l. · {formatMoney(p.contract.wage)} · do {p.contract.endsSeason + 1}
                </span>
              </span>
              <span className="hidden font-mono text-sm md:block">{p.age}</span>
              <span className="hidden font-mono text-sm md:block">{formatMoney(p.contract.wage)}</span>
              <span className={`hidden font-mono text-sm md:block ${expiring ? 'font-medium text-red' : ''}`}>30.06.{p.contract.endsSeason + 1}</span>
              <span className="hidden text-sm md:block">
                <Stars value={stars(overall(p))} />
              </span>
              <span className="flex items-center justify-end gap-2 md:justify-start">
                <span className="text-xs md:hidden">
                  <Stars value={stars(overall(p))} />
                </span>
                <Tag tone={fitTone(f)}>{f}</Tag>
              </span>
            </button>
          );
        })}
        {squad.length === 0 && <p className="m-0 p-6 text-center text-sm text-muted">Brak piłkarzy w tej grupie.</p>}
      </Paper>
      <p className="mt-2 text-xs text-sage">Fit to dopasowanie do stylu trenera (0–100). Czerwona data: umowa kończy się po tym sezonie.</p>
    </div>
  );
}
