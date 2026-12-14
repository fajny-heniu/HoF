import { useRef, useState } from 'react';
import { useStore } from '../store';
import { randomSeed } from '../engine/rng';
import { overall, PHILOSOPHIES } from '../engine/ratings';
import { formatMoney } from '../engine/economy';
import { Button, ClubBadge, Paper, Stars, Tag } from './common';

export function StartScreen() {
  const { hasSave, continueSaved, newWorld, draft, importSave } = useStore();
  const [seed, setSeed] = useState(() => randomSeed());
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');

  if (draft) return <ClubPicker />;

  return (
    <div className="safe-pad mx-auto grid min-h-dvh max-w-5xl items-center gap-8 px-6 py-8 md:grid-cols-[1.1fr_1fr]">
      <div>
        <div className="lbl text-brass">Gabinet dyrektora sportowego</div>
        <h1 className="mb-0 mt-2 font-serif text-5xl font-black leading-none text-cream sm:text-6xl">Head of Football</h1>
        <p className="mt-4 max-w-md text-sage">Nie jesteś trenerem. Budujesz klub: ludzie, pieniądze, kontrakty. Fikcyjna polska Ekstraliga, jeden sezon na start.</p>
        {hasSave && (
          <Button onClick={() => void continueSaved()} className="mt-4">
            Kontynuuj karierę →
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <Paper>
          <div className="font-serif text-lg font-bold">Nowa gra</div>
          <label className="lbl mt-3 block text-muted" htmlFor="seed">
            Numer świata (ten sam numer = ten sam świat)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="seed"
              inputMode="numeric"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value.replace(/\D/g, '')) || 0)}
              className="w-full border border-rule bg-paper2 px-3 py-2 font-mono"
            />
            <Button variant="paper" onClick={() => setSeed(randomSeed())} aria-label="Losuj numer">
              🎲
            </Button>
          </div>
          {hasSave && <p className="mb-0 mt-2 text-xs text-red">Nowa gra zastąpi obecny zapis po wybraniu klubu.</p>}
          <Button onClick={() => newWorld(seed)} className="mt-3 w-full">
            Wylosuj ligę
          </Button>
        </Paper>
        <div className="flex flex-wrap gap-3 text-sm text-sage">
          <button type="button" className="underline" onClick={() => fileRef.current?.click()}>
            Wczytaj zapis z pliku
          </button>
        </div>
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
        <details className="text-sm text-sage">
          <summary className="cursor-pointer underline">Wklej skopiowany zapis</summary>
          <textarea
            className="mt-2 h-20 w-full border border-line bg-rail p-2 font-mono text-xs text-cream"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="Wklej tu tekst zapisu"
          />
          <Button
            variant="ghost"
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
        {error && <p className="text-sm text-red">{error}</p>}
      </div>
    </div>
  );
}

function ClubPicker() {
  const { draft, chooseClub } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  if (!draft) return null;
  const clubs = [...draft.clubs].sort((a, b) => a.difficulty - b.difficulty || b.reputation - a.reputation);
  const target = (t: number) => (t <= 6 ? 'Pierwsza szóstka' : t <= 8 ? 'Pierwsza ósemka' : t <= 10 ? 'Do 10. miejsca' : 'Utrzymanie');
  const sel = clubs.find((c) => c.id === picked);
  const squad = sel ? draft.players.filter((p) => p.clubId === sel.id) : [];
  const starsList = squad.filter((p) => p.squadRole === 'gwiazda').sort((a, b) => overall(b) - overall(a));
  const coach = sel ? draft.coaches.find((k) => k.id === sel.coachId) : undefined;

  return (
    <div className="safe-pad mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[1fr_1fr]">
      <div>
        <h1 className="m-0 font-serif text-3xl font-bold text-cream">Wybierz klub</h1>
        <p className="mt-1 text-sm text-sage">
          Ekstraliga {draft.seasonYear}/{String(draft.seasonYear + 1).slice(2)}. Trudność 1–5: im wyżej, tym mniej pieniędzy i mniej cierpliwości.
        </p>
        <div className="paper divide-y divide-rule">
          {clubs.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPicked(c.id)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${picked === c.id ? 'bg-[#E6DCC3]' : 'hover:bg-paper2'}`}
            >
              <ClubBadge club={c} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{c.name}</div>
                <div className="font-mono text-xs text-muted">budżet {formatMoney(c.finances.annualBudget)}</div>
              </div>
              <Stars value={c.difficulty} />
            </button>
          ))}
        </div>
      </div>
      <div className="md:sticky md:top-6 md:self-start">
        {sel ? (
          <section className="bg-paper2 p-5 text-ink shadow-[0_10px_24px_rgba(0,0,0,.35)]">
            <div className="flex items-center gap-3 border-b-2 border-double border-ink pb-3">
              <ClubBadge club={sel} size={44} />
              <div>
                <div className="lbl text-muted">Teczka klubu</div>
                <div className="font-serif text-xl font-bold leading-tight">{sel.name}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <div>
                Trudność: <Stars value={sel.difficulty} />
              </div>
              <div>
                Cel zarządu: <b>{target(sel.targetPosition)}</b>
              </div>
              <div>Problem na start: {sel.startProblem}</div>
              <div>
                Trener: {coach?.firstName} {coach?.lastName} ({coach && PHILOSOPHIES[coach.philosophy].name})
              </div>
              <div className="flex flex-wrap items-center gap-1">
                Gwiazdy:
                {starsList.map((p) => (
                  <Tag key={p.id} tone="brass">
                    {p.lastName} {overall(p)}
                  </Tag>
                ))}
              </div>
              <div className="font-mono text-xs text-muted">
                Stadion {sel.stadium.toLocaleString('pl-PL')} miejsc · reputacja {sel.reputation}
              </div>
            </div>
            <Button className="mt-4 w-full" onClick={() => chooseClub(sel.id)}>
              Podpisz umowę →
            </Button>
          </section>
        ) : (
          <p className="text-sage">Wybierz klub z listy, żeby zobaczyć jego teczkę.</p>
        )}
      </div>
    </div>
  );
}
