import { useEffect, type ReactNode } from 'react';
import { useStore } from '../store';
import { clubCoach, squadOf, userClub } from '../engine/season';
import { ATTR_LABEL, POSITION_LABEL, type AttrKey, type Player } from '../engine/types';
import { OUTFIELD_ATTRS, PHILOSOPHIES, fitFor, fitLabel, overall, stars } from '../engine/ratings';
import { formatMoney, marketValue } from '../engine/economy';
import { pickLineup, teamStrength } from '../engine/match';
import { formatWeekDate } from '../engine/schedule';
import { Button, ConfirmButton, Paper, PaperTitle, Sheet, Stars, Tag, fitTone, num } from './common';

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
    <Sheet title={m.title} onClose={() => open(null)} back="Biurko">
      <div className="max-w-2xl bg-paper2 p-6 text-ink shadow-[0_10px_24px_rgba(0,0,0,.35)]">
        <div className="flex justify-between gap-3 border-b border-rule pb-2">
          <span className="lbl text-muted">Od: {m.from}</span>
          <span className="font-mono text-xs text-muted">tydz. {m.week}</span>
        </div>
        <h2 className="mb-0 mt-3 font-serif text-2xl font-bold">{m.title}</h2>
        <p className="mt-3 whitespace-pre-line font-mono text-sm leading-relaxed">{m.body}</p>
        {m.playerId && (
          <Button variant="paper" className="mt-2" onClick={() => open({ kind: 'player', id: m.playerId! })}>
            Otwórz teczkę piłkarza
          </Button>
        )}
      </div>
    </Sheet>
  );
}

function Info({ label, value, warn }: { label: string; value: ReactNode; warn?: boolean }) {
  return (
    <div>
      <div className="lbl text-muted">{label}</div>
      <div className={`mt-0.5 font-mono ${warn ? 'text-red' : ''}`}>{value}</div>
    </div>
  );
}

function PlayerSheet({ id }: { id: string }) {
  const { game, open } = useStore();
  const p = game?.players.find((x) => x.id === id);
  if (!game || !p) return null;
  const club = userClub(game);
  const coach = clubCoach(game, game.userClubId);
  const fit = coach ? fitFor(p, coach.philosophy) : 50;
  const ovr = overall(p);
  const attrs: AttrKey[] = p.position === 'GK' ? ['goalkeeping', 'decisions', 'composure', 'strength', 'passing', 'pace'] : OUTFIELD_ATTRS;
  const keys = coach ? PHILOSOPHIES[coach.philosophy].keyAttrs : [];
  const avg = p.stats.ratedApps ? p.stats.ratingSum / p.stats.ratedApps : 0;
  const expiring = p.contract.endsSeason <= game.seasonYear;
  return (
    <Sheet title="Teczka piłkarza" onClose={() => open(null)} back="Wróć">
      <div className="grid max-w-5xl gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Paper>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded font-serif text-2xl font-bold" style={{ background: club.colors[0], color: club.colors[1] }}>
              {p.firstName[0]}
              {p.lastName[0]}
            </div>
            <div className="min-w-0">
              <h2 className="m-0 font-serif text-2xl font-bold leading-tight">
                {p.firstName} {p.lastName}
              </h2>
              <div className="font-mono text-sm text-muted">
                {POSITION_LABEL[p.position]}
                {p.altPositions.length ? ` / ${p.altPositions.map((x) => POSITION_LABEL[x]).join(', ')}` : ''} · {p.age} lat · {p.nationality}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Stars value={stars(ovr)} />
                <Tag tone={fitTone(fit)}>
                  fit {fit} · {fitLabel(fit)}
                </Tag>
                <Tag>{p.personality}</Tag>
                {p.homegrown && <Tag tone="navy">wychowanek</Tag>}
                {p.injuryWeeks > 0 && <Tag tone="red">uraz {p.injuryWeeks} tyg.</Tag>}
                {p.suspended > 0 && <Tag tone="red">zawieszony</Tag>}
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-2">
            {attrs.map((k) => (
              <div key={k} className="flex items-center gap-3 text-sm">
                <div className={`w-28 ${keys.includes(k) ? 'font-semibold text-green' : 'text-muted'}`}>{ATTR_LABEL[k]}</div>
                <div className="h-2 flex-1 rounded bg-rule">
                  <div className={`h-2 rounded ${keys.includes(k) ? 'bg-green' : 'bg-brassdk'}`} style={{ width: `${(p.attrs[k] / 20) * 100}%` }} />
                </div>
                <div className="w-6 text-right font-mono">{p.attrs[k]}</div>
              </div>
            ))}
          </div>
          <p className="mb-0 mt-3 text-xs text-muted">
            Zielone cechy są kluczowe dla stylu trenera. Ocena ogólna {ovr}, potencjał według sztabu {Math.max(ovr, p.potential - 5)}–{p.potential + 5}.
          </p>
        </Paper>

        <div className="flex flex-col gap-5">
          <section className="bg-paper2 p-5 text-ink shadow-[0_10px_24px_rgba(0,0,0,.35)]">
            <div className="flex justify-between border-b-2 border-double border-ink pb-1">
              <span className="font-serif font-bold">Umowa o pracę</span>
              <span className="font-mono text-xs text-muted">{club.name}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
              <Info label="Pensja" value={`${formatMoney(p.contract.wage)}/mies.`} />
              <Info label="Obowiązuje do" value={`30.06.${p.contract.endsSeason + 1}`} warn={expiring} />
              <Info label="Wartość rynkowa" value={formatMoney(marketValue(p, game.seasonYear))} />
              <Info label="Klauzula odstępnego" value={p.contract.releaseClause ? formatMoney(p.contract.releaseClause) : 'brak'} />
            </div>
            {expiring && <p className="mb-0 mt-3 text-xs text-red">Umowa wygasa po tym sezonie. Rozmowy o przedłużeniu wejdą w etapie 3.</p>}
          </section>
          <Paper>
            <PaperTitle>Sezon</PaperTitle>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <Info label="Mecze" value={p.stats.apps} />
              <Info label="Minuty" value={p.stats.minutes} />
              <Info label="Śr. ocena" value={avg ? num(avg, 2) : '–'} />
              <Info label="Gole" value={p.stats.goals} />
              <Info label="Asysty" value={p.stats.assists} />
              <Info label="Czyste konta" value={p.stats.cleanSheets} />
              <Info label="Forma" value={num(p.form)} />
              <Info label="Morale" value={`${Math.round(p.morale)}/10`} />
              <Info label="Kartki" value={`${p.stats.yellow} ż / ${p.stats.red} cz`} />
            </div>
          </Paper>
        </div>
      </div>
    </Sheet>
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
  const cards = r.events.filter((e) => e.type === 'yellow' || e.type === 'red');
  const userSide = f.homeId === game.userClubId ? 'home' : 'away';
  const coach = clubCoach(game, game.userClubId);
  const myRatings = r.ratings.filter((x) => x.side === userSide).sort((a, b) => b.rating - a.rating);
  const injuries = r.events.filter((e) => e.type === 'injury' && e.side === userSide);
  const minute = (m: number) => (m > 90 ? `90+${m - 90}'` : `${m}'`);
  const statRow = (label: string, h: ReactNode, a: ReactNode) => (
    <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2 text-[13px]">
      <span className="font-mono">{h}</span>
      <span className="text-center">{label}</span>
      <span className="text-right font-mono">{a}</span>
    </div>
  );

  return (
    <Sheet title={`${f.round}. kolejka`} onClose={() => open(null)} back="Biurko">
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <article className="torn self-start -rotate-[0.4deg] bg-news px-5 pb-8 pt-5 text-[#1E1C18] shadow-[0_12px_28px_rgba(0,0,0,.4)] sm:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-[3px] border-double border-[#1E1C18] pb-2">
            <span className="font-serif text-2xl font-black tracking-tight">Kurier Ligowy</span>
            <span className="font-mono text-xs">{formatWeekDate(game.seasonYear, f.week)} · Sport</span>
          </div>
          <h1 className="mb-0 mt-3 font-serif text-3xl font-black leading-[1.03] sm:text-[44px]">{rep?.headline ?? `${home.name} – ${away.name}`}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-[#1E1C18] py-2">
            <span className="font-serif text-lg font-bold">{home.name}</span>
            <span className="font-serif text-4xl font-black leading-none">
              {r.homeGoals} : {r.awayGoals}
            </span>
            <span className="font-serif text-lg font-bold">{away.name}</span>
            {rep && rep.attendance > 0 && <span className="ml-auto font-mono text-xs">{rep.attendance.toLocaleString('pl-PL')} widzów</span>}
          </div>
          {rep && (
            <div className="mt-4 gap-6 font-[Georgia,serif] text-[15px] leading-relaxed md:columns-2">
              {rep.narrative.map((t, i) => (
                <p key={i} className="mb-3 mt-0">
                  {i === 0 && <b>{home.city.toUpperCase()}. </b>}
                  {t}
                </p>
              ))}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-[#1E1C18] pt-2 font-mono text-[13px]">
            <span>
              <b>Bramki:</b>{' '}
              {goals.length
                ? goals.map((g) => `${minute(g.minute)} ${pl(g.playerId)?.lastName}${g.side === 'away' ? ` (${away.nick})` : ''}`).join(', ')
                : 'brak'}
            </span>
            {cards.length > 0 && (
              <span>
                <b>Kartki:</b> {cards.map((c) => `${pl(c.playerId)?.lastName}${c.type === 'red' ? ' (cz)' : ''}`).join(', ')}
              </span>
            )}
          </div>
        </article>

        <div className="flex flex-col gap-5">
          {!r.walkover && (
            <Paper>
              <div className="lbl mb-3 text-muted">Statystyki</div>
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2 text-[13px]">
                  <span className="font-mono">{r.homeStats.possession}%</span>
                  <div className="flex h-2">
                    <div className="h-2" style={{ width: `${r.homeStats.possession}%`, background: home.colors[0] === '#ffffff' ? '#2E6A45' : home.colors[0] }} />
                    <div className="h-2 flex-1 bg-[#8A8FA8]" />
                  </div>
                  <span className="text-right font-mono">{r.awayStats.possession}%</span>
                </div>
                <div className="-mt-1.5 text-center text-xs text-muted">posiadanie piłki</div>
                {statRow('strzały', r.homeStats.shots, r.awayStats.shots)}
                {statRow('celne', r.homeStats.shotsOnTarget, r.awayStats.shotsOnTarget)}
                {statRow('xG', num(r.homeStats.xg), num(r.awayStats.xg))}
                {statRow('rzuty rożne', r.homeStats.corners, r.awayStats.corners)}
              </div>
            </Paper>
          )}

          {rep && (
            <section className="bg-[#FFFDF6] p-5 text-ink shadow-[0_10px_24px_rgba(0,0,0,.35)]">
              <div className="lbl text-muted">Mail od trenera</div>
              <div className="mt-2 border-b border-rule pb-2 text-[12px] leading-5 text-muted">
                <div>
                  <b className="text-ink">Od:</b> {coach ? `${coach.firstName} ${coach.lastName}` : 'Trener'}
                </div>
                <div>
                  <b className="text-ink">Temat:</b> {home.nick} – {away.nick}: wnioski i oceny
                </div>
              </div>
              <div className="mt-2 text-[13px] leading-7">
                {myRatings.slice(0, 3).map((x) => (
                  <button key={x.playerId} type="button" className="flex w-full justify-between" onClick={() => open({ kind: 'player', id: x.playerId })}>
                    <span>
                      {pl(x.playerId)?.lastName} {pl(x.playerId)?.firstName[0]}. ({POSITION_LABEL[pl(x.playerId)!.position]})
                    </span>
                    <b className="font-mono">{num(x.rating)}</b>
                  </button>
                ))}
                {injuries.map((e) => (
                  <div key={e.playerId} className="flex justify-between text-red">
                    <span>{pl(e.playerId)?.lastName}</span>
                    <span>uraz · {pl(e.playerId)?.injuryWeeks} tyg.</span>
                  </div>
                ))}
                <div className="mt-2 border-t border-rule pt-2 leading-normal">{rep.coachQuote}</div>
              </div>
            </section>
          )}

          {rep && (
            <Paper>
              <div className="lbl mb-2 text-muted">Skutki dla klubu</div>
              <div className="flex flex-col gap-2 text-sm">
                <div>{rep.boardReaction}</div>
                <div>{rep.fansReaction}</div>
                <div className="text-muted">
                  Zaufanie zarządu teraz: <b className="font-mono text-ink">{Math.round(game.boardTrust)}%</b>
                </div>
              </div>
            </Paper>
          )}

          {r.ratings.length > 0 && (
            <details className="paper p-4">
              <summary className="lbl cursor-pointer text-muted">Wszystkie oceny</summary>
              <div className="mt-3 grid grid-cols-2 gap-4 font-mono text-[13px]">
                {(['home', 'away'] as const).map((side) => (
                  <div key={side}>
                    <div className="mb-1 font-sans font-semibold">{side === 'home' ? home.nick : away.nick}</div>
                    {r.ratings
                      .filter((x) => x.side === side)
                      .sort((a, b) => b.minutes - a.minutes || b.rating - a.rating)
                      .map((x) => (
                        <div key={x.playerId} className="flex justify-between">
                          <span className="truncate">
                            {pl(x.playerId)?.lastName}
                            {x.minutes < 90 ? ` ${x.minutes}'` : ''}
                          </span>
                          <span className={x.rating >= 7.5 ? 'text-green' : x.rating < 6 ? 'text-red' : ''}>{num(x.rating)}</span>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </details>
          )}

          <Button variant="ghost" onClick={() => open(null)}>← Wróć do biurka</Button>
        </div>
      </div>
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
    <Sheet title="Wolni trenerzy" onClose={() => open(null)} back="Klub">
      <p className="mt-0 max-w-3xl text-sm text-sage">
        Zwolnienie obecnego trenera kosztuje 50% pozostałej pensji z kontraktu i obniża zaufanie zarządu. „Fit drużyny” pokazuje, jak obecna kadra pasuje do stylu kandydata.
      </p>
      <div className="grid max-w-5xl gap-4 md:grid-cols-2">
        {free.map((c) => {
          const st = teamStrength(pickLineup(squad, c), c);
          const phil = PHILOSOPHIES[c.philosophy];
          return (
            <Paper key={c.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-serif text-lg font-bold">
                    {c.firstName} {c.lastName}
                  </div>
                  <div className="font-mono text-xs text-muted">
                    {c.age} l. · {c.personality} · {formatMoney(c.wage)}/mies.
                  </div>
                </div>
                <Tag tone={fitTone(st.teamFit)}>fit {Math.round(st.teamFit)}</Tag>
              </div>
              <div className="mt-2 text-sm">
                <b>{phil.name}</b> ({phil.formation}) · taktyka {c.tactics} · ludzie {c.manManagement} · młodzież {c.youth}
              </div>
              <ConfirmButton
                className="mt-3 w-full text-sm"
                question={`Zatrudnić ${c.firstName} ${c.lastName}${current ? ` i zwolnić ${current.lastName}` : ''}?`}
                onConfirm={() => hire(c.id)}
              >
                Zatrudnij
              </ConfirmButton>
            </Paper>
          );
        })}
      </div>
    </Sheet>
  );
}
