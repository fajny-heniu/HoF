import { useEffect } from 'react';
import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { ATTR_LABEL, POSITION_LABEL, type AttrKey, type Player } from '../engine/types';
import { OUTFIELD_ATTRS, PHILOSOPHIES, fitFor, fitLabel, overall, stars } from '../engine/ratings';
import { formatMoney, marketValue } from '../engine/economy';
import { pickLineup, teamStrength } from '../engine/match';
import { Button, Card, ClubBadge, ConfirmButton, Pill, SectionTitle, Sheet, Stars, fitTone } from './common';

export function Overlays() {
  const { overlay } = useStore();
  if (!overlay) return null;
  if (overlay.kind === 'player') return <PlayerSheet id={overlay.id} />;
  if (overlay.kind === 'report') return <ReportSheet fixtureId={overlay.fixtureId} />;
  if (overlay.kind === 'message') return <MessageSheet id={overlay.id} />;
  return <CoachesSheet />;
}

function MessageSheet({ id }: { id: string }) {
  const { game, open, markRead } = useStore();
  const m = game?.inbox.find((x) => x.id === id);
  useEffect(() => {
    if (m && !m.read) markRead(m.id);
  }, [m, markRead]);
  if (!m) return null;
  return (
    <Sheet title={m.from} onClose={() => open(null)}>
      <div className="text-xs text-slate-500">Tydzień {m.week}</div>
      <h2 className="mt-1 text-xl font-semibold">{m.title}</h2>
      <p className="mt-3 whitespace-pre-line text-slate-300">{m.body}</p>
      {m.playerId && (
        <Button variant="secondary" className="mt-4" onClick={() => open({ kind: 'player', id: m.playerId! })}>
          Karta piłkarza
        </Button>
      )}
    </Sheet>
  );
}

function PlayerSheet({ id }: { id: string }) {
  const { game, open } = useStore();
  const p = game?.players.find((x) => x.id === id);
  if (!game || !p) return null;
  const coach = clubCoach(game, game.userClubId);
  const fit = coach ? fitFor(p, coach.philosophy) : 50;
  const ovr = overall(p);
  const attrs: AttrKey[] = p.position === 'GK' ? ['goalkeeping', 'decisions', 'composure', 'strength', 'passing', 'pace'] : OUTFIELD_ATTRS;
  const keys = coach ? PHILOSOPHIES[coach.philosophy].keyAttrs : [];
  const avg = p.stats.ratedApps ? p.stats.ratingSum / p.stats.ratedApps : 0;
  const potLow = Math.max(ovr, p.potential - 5);
  const potHigh = p.potential + 5;
  return (
    <Sheet title={`${p.firstName} ${p.lastName}`} onClose={() => open(null)}>
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-bold" style={{ background: userClub(game).colors[0], color: userClub(game).colors[1] }}>
          {p.firstName[0]}
          {p.lastName[0]}
        </div>
        <div>
          <div className="text-sm text-slate-400">
            {POSITION_LABEL[p.position]}
            {p.altPositions.length ? ` / ${p.altPositions.map((x) => POSITION_LABEL[x]).join(', ')}` : ''} · {p.age} lat · {p.nationality}
          </div>
          <div className="mt-1">
            <Stars value={stars(ovr)} /> <span className="text-sm text-slate-400">ocena {ovr}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <Pill tone={fitTone(fit)}>
              fit {fit} · {fitLabel(fit)}
            </Pill>
            <Pill>{p.personality}</Pill>
            {p.homegrown && <Pill tone="blue">wychowanek</Pill>}
            {p.injuryWeeks > 0 && <Pill tone="red">kontuzja {p.injuryWeeks} tyg.</Pill>}
            {p.suspended > 0 && <Pill tone="red">zawieszony</Pill>}
          </div>
        </div>
      </div>

      <SectionTitle>Atrybuty</SectionTitle>
      <Card>
        <div className="space-y-2">
          {attrs.map((k) => (
            <div key={k} className="flex items-center gap-3 text-sm">
              <div className={`w-28 ${keys.includes(k) ? 'font-semibold text-emerald-300' : 'text-slate-400'}`}>{ATTR_LABEL[k]}</div>
              <div className="h-2 flex-1 rounded-full bg-slate-800">
                <div className="h-2 rounded-full bg-sky-500" style={{ width: `${(p.attrs[k] / 20) * 100}%` }} />
              </div>
              <div className="w-6 text-right tabular-nums">{p.attrs[k]}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 text-xs text-slate-500">
          Zielone cechy są kluczowe dla stylu trenera. Potencjał (szacunek sztabu): {potLow}–{potHigh}.
        </div>
      </Card>

      <SectionTitle>Kontrakt i wartość</SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Info label="Pensja" value={`${formatMoney(p.contract.wage)}/mies.`} />
          <Info label="Umowa do" value={`30 czerwca ${p.contract.endsSeason + 1}`} warn={p.contract.endsSeason <= game.seasonYear} />
          <Info label="Wartość rynkowa" value={formatMoney(marketValue(p, game.seasonYear))} />
          <Info label="Klauzula odstępnego" value={p.contract.releaseClause ? formatMoney(p.contract.releaseClause) : 'brak'} />
        </div>
      </Card>

      <SectionTitle>Sezon</SectionTitle>
      <Card>
        <div className="grid grid-cols-3 gap-3 text-center text-sm">
          <Info label="Mecze" value={p.stats.apps} />
          <Info label="Minuty" value={p.stats.minutes} />
          <Info label="Śr. ocena" value={avg ? avg.toFixed(2).replace('.', ',') : '–'} />
          <Info label="Gole" value={p.stats.goals} />
          <Info label="Asysty" value={p.stats.assists} />
          <Info label="Czyste konta" value={p.stats.cleanSheets} />
          <Info label="Forma" value={p.form.toFixed(1).replace('.', ',')} />
          <Info label="Morale" value={`${Math.round(p.morale)}/10`} />
          <Info label="Kartki" value={`${p.stats.yellow} / ${p.stats.red}`} />
        </div>
      </Card>
    </Sheet>
  );
}

function Info({ label, value, warn }: { label: string; value: React.ReactNode; warn?: boolean }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`font-semibold ${warn ? 'text-amber-400' : ''}`}>{value}</div>
    </div>
  );
}

function ReportSheet({ fixtureId }: { fixtureId: string }) {
  const { game, open, markRead } = useStore();
  const f = game?.fixtures.find((x) => x.id === fixtureId);
  const msg = game?.inbox.find((m) => m.fixtureId === fixtureId);
  useEffect(() => {
    if (msg && !msg.read) markRead(msg.id);
  }, [msg, markRead]);
  if (!game || !f?.result) return null;
  const r = f.result;
  const rep = r.report;
  const home = game.clubs.find((c) => c.id === f.homeId)!;
  const away = game.clubs.find((c) => c.id === f.awayId)!;
  const pl = (id?: string): Player | undefined => game.players.find((p) => p.id === id);
  const goals = r.events.filter((e) => e.type === 'goal');
  const stat = (label: string, h: React.ReactNode, a: React.ReactNode) => (
    <div className="flex justify-between border-t border-slate-800 py-1.5 text-sm first:border-t-0">
      <span className="w-16 tabular-nums">{h}</span>
      <span className="text-slate-400">{label}</span>
      <span className="w-16 text-right tabular-nums">{a}</span>
    </div>
  );
  const ratings = (side: 'home' | 'away') =>
    r.ratings
      .filter((x) => x.side === side)
      .sort((a, b) => b.minutes - a.minutes || b.rating - a.rating)
      .map((x) => (
        <div key={x.playerId} className="flex justify-between py-0.5 text-sm">
          <button type="button" className="truncate text-left" onClick={() => pl(x.playerId)?.clubId === game.userClubId && open({ kind: 'player', id: x.playerId })}>
            {pl(x.playerId)?.lastName} {x.minutes < 90 && <span className="text-xs text-slate-500">{x.minutes}′</span>}
          </button>
          <span className={`tabular-nums ${x.rating >= 7.5 ? 'text-emerald-400' : x.rating < 6 ? 'text-rose-400' : ''}`}>{x.rating.toFixed(1).replace('.', ',')}</span>
        </div>
      ));

  return (
    <Sheet title={`${f.round}. kolejka`} onClose={() => open(null)}>
      {rep && <h2 className="text-2xl font-bold leading-tight">{rep.headline}</h2>}
      <Card className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 flex-col items-center gap-1 text-center">
            <ClubBadge club={home} size={40} />
            <div className="text-sm font-semibold">{home.nick}</div>
          </div>
          <div className="text-4xl font-bold tabular-nums">
            {r.homeGoals}:{r.awayGoals}
          </div>
          <div className="flex flex-1 flex-col items-center gap-1 text-center">
            <ClubBadge club={away} size={40} />
            <div className="text-sm font-semibold">{away.nick}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
          <div>
            {goals
              .filter((g) => g.side === 'home')
              .map((g, i) => (
                <div key={i}>
                  ⚽ {pl(g.playerId)?.lastName} {g.minute}′
                </div>
              ))}
          </div>
          <div className="text-right">
            {goals
              .filter((g) => g.side === 'away')
              .map((g, i) => (
                <div key={i}>
                  {pl(g.playerId)?.lastName} {g.minute}′ ⚽
                </div>
              ))}
          </div>
        </div>
      </Card>

      {!r.walkover && (
        <Card className="mt-3">
          {stat('Posiadanie', `${r.homeStats.possession}%`, `${r.awayStats.possession}%`)}
          {stat('Strzały (celne)', `${r.homeStats.shots} (${r.homeStats.shotsOnTarget})`, `${r.awayStats.shots} (${r.awayStats.shotsOnTarget})`)}
          {stat('xG', r.homeStats.xg.toFixed(1).replace('.', ','), r.awayStats.xg.toFixed(1).replace('.', ','))}
          {stat('Rzuty rożne', r.homeStats.corners, r.awayStats.corners)}
          {stat(
            'Kartki',
            `${r.events.filter((e) => e.side === 'home' && e.type === 'yellow').length} / ${r.events.filter((e) => e.side === 'home' && e.type === 'red').length}`,
            `${r.events.filter((e) => e.side === 'away' && e.type === 'yellow').length} / ${r.events.filter((e) => e.side === 'away' && e.type === 'red').length}`,
          )}
        </Card>
      )}

      {rep && (
        <>
          <SectionTitle>Relacja</SectionTitle>
          <div className="space-y-3 text-slate-300">
            {rep.narrative.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
          <SectionTitle>Trener po meczu</SectionTitle>
          <Card className="border-l-4 border-l-emerald-600">
            <p className="italic">„{rep.coachQuote}”</p>
            <div className="mt-2 text-xs text-slate-400">
              {clubCoach(game, game.userClubId)?.firstName} {clubCoach(game, game.userClubId)?.lastName}
            </div>
          </Card>
          <div className="mt-3 space-y-1 text-sm text-slate-400">
            <div>🏛️ {rep.boardReaction}</div>
            <div>📣 {rep.fansReaction}</div>
          </div>
        </>
      )}

      {r.ratings.length > 0 && (
        <>
          <SectionTitle>Oceny</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <Card className="!p-3">
              <div className="mb-1 text-xs text-slate-400">{home.nick}</div>
              {ratings('home')}
            </Card>
            <Card className="!p-3">
              <div className="mb-1 text-xs text-slate-400">{away.nick}</div>
              {ratings('away')}
            </Card>
          </div>
        </>
      )}
    </Sheet>
  );
}

function CoachesSheet() {
  const { game, open, hire } = useStore();
  if (!game) return null;
  const club = userClub(game);
  const squad = squadOf(game, club.id);
  const current = clubCoach(game, club.id);
  const free = game.coaches.filter((c) => c.clubId === null);
  return (
    <Sheet title="Wolni trenerzy" onClose={() => open(null)}>
      <p className="text-sm text-slate-400">
        Zwolnienie obecnego trenera kosztuje 50% pozostałej pensji z kontraktu i obniża zaufanie zarządu. „Fit drużyny” pokazuje, jak obecna kadra pasuje do stylu kandydata.
      </p>
      <div className="mt-3 space-y-2">
        {free.map((c) => {
          const st = teamStrength(pickLineup(squad, c), c);
          const phil = PHILOSOPHIES[c.philosophy];
          return (
            <Card key={c.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">
                    {c.firstName} {c.lastName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {c.age} l. · {c.personality} · {formatMoney(c.wage)}/mies.
                  </div>
                </div>
                <Pill tone={fitTone(st.teamFit)}>fit {Math.round(st.teamFit)}</Pill>
              </div>
              <div className="mt-2 text-sm">
                {phil.name} ({phil.formation}) · taktyka {c.tactics} · ludzie {c.manManagement} · młodzież {c.youth}
              </div>
              <ConfirmButton
                className="mt-3 w-full text-sm"
                question={`Zatrudnić ${c.firstName} ${c.lastName}${current ? ` i zwolnić ${current.lastName}` : ''}?`}
                onConfirm={() => hire(c.id)}
              >
                Zatrudnij
              </ConfirmButton>
            </Card>
          );
        })}
      </div>
    </Sheet>
  );
}
