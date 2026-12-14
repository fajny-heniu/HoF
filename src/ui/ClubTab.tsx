import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { PHILOSOPHIES } from '../engine/ratings';
import { pickLineup, teamStrength } from '../engine/match';
import { formatMoney, wageBill } from '../engine/economy';
import { ATTR_LABEL } from '../engine/types';
import { Button, Card, Pill, SectionTitle, Stars, fitTone } from './common';

export function ClubTab() {
  const { game, open } = useStore();
  if (!game) return null;
  const club = userClub(game);
  const coach = clubCoach(game, club.id);
  const squad = squadOf(game, club.id);
  const lineup = pickLineup(squad, coach);
  const st = teamStrength(lineup, coach);
  const bill = wageBill(game.players, club.id);
  const phil = coach ? PHILOSOPHIES[coach.philosophy] : undefined;
  const f = club.finances;

  return (
    <div>
      <SectionTitle>Trener</SectionTitle>
      {coach && phil && (
        <Card>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold">
                {coach.firstName} {coach.lastName}
              </div>
              <div className="text-xs text-slate-400">
                {coach.age} l. · {coach.personality} · {formatMoney(coach.wage)}/mies. · umowa do {coach.contractEndsSeason + 1}
              </div>
            </div>
            <Pill tone={fitTone(st.teamFit)}>fit drużyny {Math.round(st.teamFit)}</Pill>
          </div>
          <div className="mt-3 rounded-xl bg-slate-950 p-3">
            <div className="text-sm font-semibold">
              {phil.name} · {phil.formation}
            </div>
            <div className="text-sm text-slate-400">{phil.description}</div>
            <div className="mt-1 text-xs text-slate-400">Kluczowe cechy: {phil.keyAttrs.map((k) => ATTR_LABEL[k]).join(', ')}</div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <Skill label="Taktyka" v={coach.tactics} />
            <Skill label="Zarządzanie ludźmi" v={coach.manManagement} />
            <Skill label="Rozwój młodych" v={coach.youth} />
            <Skill label="Motywacja" v={coach.motivation} />
          </div>
          <div className="mt-3 text-xs text-slate-400">
            Mnożnik siły drużyny: <b className="text-slate-200">{st.multiplier.toFixed(2).replace('.', ',')}</b> (dopasowanie, taktyka, morale, zmęczenie)
          </div>
          <Button variant="secondary" className="mt-3 w-full" onClick={() => open({ kind: 'coaches' })}>
            Zmień trenera
          </Button>
        </Card>
      )}

      <SectionTitle>Finanse</SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Money label="Płace (miesięcznie)" value={`${formatMoney(bill)} / ${formatMoney(f.wageLimit)}`} warn={bill > f.wageLimit * 0.95} />
          <Money label="Budżet transferowy" value={formatMoney(f.transferBudget)} />
          <Money label="Saldo sezonu" value={formatMoney(f.seasonIncome - f.seasonExpenses)} warn={f.seasonIncome - f.seasonExpenses < -2_000_000} />
          <Money label="Stan kasy" value={formatMoney(f.balance)} warn={f.balance < 0} />
        </div>
        <div className="mt-3 h-2 rounded-full bg-slate-800">
          <div className={`h-2 rounded-full ${bill > f.wageLimit * 0.95 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (bill / f.wageLimit) * 100)}%` }} />
        </div>
        <div className="mt-1 text-xs text-slate-500">Wykorzystanie budżetu płacowego: {Math.round((bill / f.wageLimit) * 100)}%</div>
      </Card>

      <SectionTitle>Klub</SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Money label="Trudność" value={<Stars value={club.difficulty} />} />
          <Money label="Reputacja" value={`${club.reputation}/100`} />
          <Money label="Stadion" value={`${club.stadium.toLocaleString('pl-PL')} miejsc`} />
          <Money label="Baza kibiców" value={`${club.fanBase}/100`} />
        </div>
      </Card>
    </div>
  );
}

function Skill({ label, v }: { label: string; v: number }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold tabular-nums">{v}</span>
    </div>
  );
}

function Money({ label, value, warn }: { label: string; value: React.ReactNode; warn?: boolean }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`font-semibold ${warn ? 'text-amber-400' : ''}`}>{value}</div>
    </div>
  );
}
