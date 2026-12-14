import type { ReactNode } from 'react';
import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { PHILOSOPHIES } from '../engine/ratings';
import { pickLineup, teamStrength } from '../engine/match';
import { formatMoney, wageBill } from '../engine/economy';
import { ATTR_LABEL } from '../engine/types';
import { Button, Paper, PaperTitle, Stars, Tag, fitTone, num } from './common';

export function ClubTab() {
  const { game, open } = useStore();
  if (!game) return null;
  const club = userClub(game);
  const coach = clubCoach(game, club.id);
  const squad = squadOf(game, club.id);
  const st = teamStrength(pickLineup(squad, coach), coach);
  const bill = wageBill(game.players, club.id);
  const phil = coach ? PHILOSOPHIES[coach.philosophy] : undefined;
  const f = club.finances;
  const season = f.seasonIncome - f.seasonExpenses;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {coach && phil && (
        <Paper>
          <PaperTitle aside="Pierwszy trener">
            {coach.firstName} {coach.lastName}
          </PaperTitle>
          <div className="text-sm text-muted">
            {coach.age} l. · {coach.personality} · {formatMoney(coach.wage)}/mies. · umowa do 30.06.{coach.contractEndsSeason + 1}
          </div>
          <div className="mt-3 rounded border border-rule bg-paper2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-serif text-lg font-bold">
                {phil.name} <span className="font-mono text-sm font-normal text-muted">{phil.formation}</span>
              </div>
              <Tag tone={fitTone(st.teamFit)}>fit drużyny {Math.round(st.teamFit)}</Tag>
            </div>
            <div className="text-sm text-muted">{phil.description}</div>
            <div className="mt-1 text-sm">Kluczowe cechy: {phil.keyAttrs.map((k) => ATTR_LABEL[k]).join(', ')}</div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-sm">
            <Row label="Taktyka" value={coach.tactics} />
            <Row label="Ludzie" value={coach.manManagement} />
            <Row label="Rozwój młodych" value={coach.youth} />
            <Row label="Motywacja" value={coach.motivation} />
          </div>
          <div className="mt-3 text-xs text-muted">
            Mnożnik siły drużyny: <b className="font-mono text-ink">{num(st.multiplier, 2)}</b> (dopasowanie, taktyka, morale, zmęczenie)
          </div>
          <Button variant="paper" className="mt-3 w-full" onClick={() => open({ kind: 'coaches' })}>
            Zmień trenera
          </Button>
        </Paper>
      )}

      <div className="flex flex-col gap-5">
        <Paper>
          <PaperTitle>Finanse</PaperTitle>
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Płace miesięcznie" value={`${formatMoney(bill)}`} sub={`limit ${formatMoney(f.wageLimit)}`} warn={bill > f.wageLimit * 0.95} />
            <Stat label="Budżet transferowy" value={formatMoney(f.transferBudget)} />
            <Stat label="Saldo sezonu" value={formatMoney(season)} warn={season < -2_000_000} />
            <Stat label="Stan kasy" value={formatMoney(f.balance)} warn={f.balance < 0} />
          </div>
          <div className="mt-4 h-2 rounded bg-rule">
            <div className={`h-2 rounded ${bill > f.wageLimit * 0.95 ? 'bg-red' : 'bg-green'}`} style={{ width: `${Math.min(100, (bill / f.wageLimit) * 100)}%` }} />
          </div>
          <div className="mt-1 text-xs text-muted">Budżet płacowy wykorzystany w {Math.round((bill / f.wageLimit) * 100)}%</div>
        </Paper>
        <Paper>
          <PaperTitle>Klub</PaperTitle>
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Trudność" value={<Stars value={club.difficulty} />} />
            <Stat label="Reputacja" value={`${club.reputation}/100`} />
            <Stat label="Stadion" value={`${club.stadium.toLocaleString('pl-PL')} miejsc`} />
            <Stat label="Baza kibiców" value={`${club.fanBase}/100`} />
          </div>
          <p className="mb-0 mt-3 text-xs text-muted">Akademia, infrastruktura i reszta sztabu wejdą w kolejnych etapach.</p>
        </Paper>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between border-b border-rule py-1">
      <span className="font-sans text-muted">{label}</span>
      <b>{value}</b>
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: ReactNode; sub?: string; warn?: boolean }) {
  return (
    <div>
      <div className="lbl text-muted">{label}</div>
      <div className={`mt-1 font-mono text-base ${warn ? 'text-red' : ''}`}>{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}
