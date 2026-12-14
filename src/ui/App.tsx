import { useEffect } from 'react';
import { useStore, type Tab } from '../store';
import { phaseName } from '../engine/schedule';
import { userClub, weekLabel } from '../engine/season';
import { StartScreen } from './StartScreen';
import { Office } from './Office';
import { Squad } from './Squad';
import { League } from './League';
import { ClubTab } from './ClubTab';
import { Market } from './Market';
import { Overlays } from './Overlays';
import { ClubBadge } from './common';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'biuro', label: 'Biuro', icon: '📥' },
  { id: 'kadra', label: 'Kadra', icon: '👥' },
  { id: 'rynek', label: 'Rynek', icon: '🤝' },
  { id: 'klub', label: 'Klub', icon: '🏟️' },
  { id: 'liga', label: 'Liga', icon: '🏆' },
];

export function App() {
  const { loaded, init, game, tab, setTab, advance, busy } = useStore();
  useEffect(() => {
    void init();
  }, [init]);

  if (!loaded) return null;
  if (!game) return <StartScreen />;

  const club = userClub(game);
  const unread = game.inbox.filter((m) => !m.read).length;
  const done = game.seasonOver || game.sacked;

  return (
    <div className="min-h-dvh pb-36">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <ClubBadge club={club} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{club.name}</div>
            <div className="truncate text-xs text-slate-400">
              {weekLabel(game)} · {phaseName(game.week)}
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-3">
        {tab === 'biuro' && <Office />}
        {tab === 'kadra' && <Squad />}
        {tab === 'rynek' && <Market />}
        {tab === 'klub' && <ClubTab />}
        {tab === 'liga' && <League />}
      </main>

      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto max-w-2xl px-3 pt-2">
          <button
            type="button"
            disabled={busy || done}
            onClick={advance}
            className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white active:bg-emerald-700 disabled:opacity-40"
          >
            {done ? (game.sacked ? 'Kariera zakończona' : 'Sezon zakończony') : busy ? 'Symulacja…' : 'Rozegraj tydzień ▸'}
          </button>
        </div>
        <nav className="mx-auto flex max-w-2xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative flex flex-1 flex-col items-center py-2 text-[11px] ${tab === t.id ? 'text-emerald-400' : 'text-slate-400'}`}
            >
              <span className="text-lg leading-none">{t.icon}</span>
              {t.label}
              {t.id === 'biuro' && unread > 0 && (
                <span className="absolute right-[22%] top-1 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">{unread}</span>
              )}
            </button>
          ))}
        </nav>
      </div>
      <Overlays />
    </div>
  );
}
