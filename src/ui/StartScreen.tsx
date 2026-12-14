import { useRef, useState } from 'react';
import { useStore } from '../store';
import { randomSeed } from '../engine/rng';
import { overall, PHILOSOPHIES } from '../engine/ratings';
import { formatMoney } from '../engine/economy';
import { Button, Card, ClubBadge, Pill, SectionTitle, Stars } from './common';

export function StartScreen() {
  const { hasSave, continueSaved, newWorld, draft, importSave } = useStore();
  const [seed, setSeed] = useState(() => randomSeed());
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');

  if (draft) return <ClubPicker />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 py-10">
      <div className="text-center">
        <div className="text-5xl">⚽</div>
        <h1 className="mt-3 text-3xl font-bold">Head of Football</h1>
        <p className="mt-2 text-slate-400">Nie jesteś trenerem. Budujesz klub: ludzie, pieniądze, kontrakty.</p>
      </div>
      {hasSave && (
        <Button onClick={() => void continueSaved()} className="mt-6">
          Kontynuuj karierę
        </Button>
      )}
      <Card className="mt-2">
        <div className="text-sm font-semibold">Nowa gra</div>
        <label className="mt-3 block text-xs text-slate-400" htmlFor="seed">
          Ziarno świata (ten sam numer = ten sam świat)
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="seed"
            inputMode="numeric"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value.replace(/\D/g, '')) || 0)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 tabular-nums"
          />
          <Button variant="secondary" onClick={() => setSeed(randomSeed())}>
            🎲
          </Button>
        </div>
        {hasSave && <p className="mt-2 text-xs text-amber-400">Nowa gra zastąpi obecny zapis po wybraniu klubu.</p>}
        <Button onClick={() => newWorld(seed)} className="mt-3 w-full">
          Wylosuj ligę
        </Button>
      </Card>
      <button type="button" className="text-sm text-slate-400 underline" onClick={() => fileRef.current?.click()}>
        Wczytaj zapis z pliku
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            importSave(await f.text());
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      />
      <details className="text-sm text-slate-400">
        <summary className="cursor-pointer text-center underline">Wklej skopiowany zapis</summary>
        <textarea
          className="mt-2 h-24 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder="Wklej tu tekst zapisu"
        />
        <Button
          variant="secondary"
          className="mt-2 w-full"
          disabled={!pasted.trim()}
          onClick={() => {
            try {
              importSave(pasted.trim());
            } catch (err) {
              setError((err as Error).message || 'Nie udało się wczytać zapisu.');
            }
          }}
        >
          Wczytaj
        </Button>
      </details>
      {error && <p className="text-center text-sm text-rose-400">{error}</p>}
    </div>
  );
}

function ClubPicker() {
  const { draft, chooseClub } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  if (!draft) return null;
  const clubs = [...draft.clubs].sort((a, b) => a.difficulty - b.difficulty || b.reputation - a.reputation);
  const target = (t: number) => (t <= 6 ? 'Pierwsza szóstka' : t <= 8 ? 'Pierwsza ósemka' : t <= 10 ? 'Do 10. miejsca' : 'Utrzymanie');

  return (
    <div className="mx-auto max-w-2xl px-4 pb-28 pt-6">
      <h1 className="text-2xl font-bold">Wybierz klub</h1>
      <p className="mt-1 text-sm text-slate-400">Ekstraliga, sezon {draft.seasonYear}/{String(draft.seasonYear + 1).slice(2)}. Trudność 1–5: im wyżej, tym mniej pieniędzy i mniej cierpliwości.</p>
      <SectionTitle>16 klubów</SectionTitle>
      <div className="space-y-2">
        {clubs.map((c) => {
          const squad = draft.players.filter((p) => p.clubId === c.id);
          const stars = squad.filter((p) => p.squadRole === 'gwiazda').sort((a, b) => overall(b) - overall(a));
          const coach = draft.coaches.find((k) => k.id === c.coachId);
          const sel = picked === c.id;
          return (
            <Card key={c.id} onClick={() => setPicked(c.id)} className={sel ? 'border-emerald-500' : ''}>
              <div className="flex items-center gap-3">
                <ClubBadge club={c} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="text-xs text-slate-400">
                    Trudność <Stars value={c.difficulty} /> · budżet {formatMoney(c.finances.annualBudget)}
                  </div>
                </div>
              </div>
              {sel && (
                <div className="mt-3 space-y-1 text-sm text-slate-300">
                  <div>
                    Cel zarządu: <b>{target(c.targetPosition)}</b>
                  </div>
                  <div>Problem: {c.startProblem}</div>
                  <div>
                    Trener: {coach?.firstName} {coach?.lastName} ({coach && PHILOSOPHIES[coach.philosophy].name})
                  </div>
                  <div>
                    Gwiazdy:{' '}
                    {stars.map((p) => (
                      <Pill key={p.id}>
                        {p.lastName} {overall(p)}
                      </Pill>
                    ))}
                  </div>
                  <div>
                    Stadion: {c.stadium.toLocaleString('pl-PL')} miejsc · reputacja {c.reputation}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <div className="safe-bottom fixed inset-x-0 bottom-0 border-t border-slate-800 bg-slate-950/95 p-3">
        <div className="mx-auto max-w-2xl">
          <Button className="w-full" disabled={!picked} onClick={() => picked && chooseClub(picked)}>
            {picked ? `Obejmij ${draft.clubs.find((c) => c.id === picked)?.name}` : 'Wybierz klub z listy'}
          </Button>
        </div>
      </div>
    </div>
  );
}
