import { useEffect, type ReactNode } from 'react';
import { useStore, type Tab } from '../store';
import { formatWeekDate, phaseName } from '../engine/schedule';
import { nextUserFixture, roundOfWeek, userClub } from '../engine/season';
import { formatMoney, wageBill } from '../engine/economy';
import { StartScreen } from './StartScreen';
import { Office } from './Office';
import { Squad } from './Squad';
import { League } from './League';
import { ClubTab } from './ClubTab';
import { Market } from './Market';
import { Overlays } from './Overlays';
import { ClubBadge } from './common';

const icon = (d: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    {d}
  </svg>
);

const TABS: { id: Tab; label: string; long: string; icon: ReactNode }[] = [
  { id: 'biuro', label: 'Biurko', long: 'Biurko', icon: icon(<path d="M3 10h18M5 10v10M19 10v10M3 6h18v4H3z" />) },
  {
    id: 'kadra',
    label: 'Kadra',
    long: 'Kadra',
    icon: icon(<path d="M9 4.5a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM2 20c1-4 4-6 7-6s6 2 7 6M16 4.5a3.5 3.5 0 010 7M18 14c2 1 3.5 3 4 6" />),
  },
  { id: 'rynek', label: 'Transfery', long: 'Transfery i agenci', icon: icon(<path d="M4 8h14l-4-4M20 16H6l4 4" />) },
  { id: 'liga', label: 'Liga', long: 'Liga i terminarz', icon: icon(<path d="M7 4h10v4a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 13v4M8 20h8" />) },
  { id: 'klub', label: 'Klub', long: 'Klub, sztab i finanse', icon: icon(<path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6" />) },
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
  const round = roundOfWeek(game.week) ?? nextUserFixture(game)?.round;
  const bill = wageBill(game.players, club.id);
  const season = `${game.seasonYear}/${String(game.seasonYear + 1).slice(2)}`;

  return (
    <div className="safe-pad min-h-dvh">
      {/* Side rail: icons on phones, full labels on desktop */}
      <nav className="fixed inset-y-0 left-0 z-30 flex w-[72px] flex-col items-center gap-2 border-r border-line bg-rail py-3 lg:w-[232px] lg:items-stretch lg:px-4 lg:py-6">
        <div className="mb-3 flex items-center justify-center gap-3 lg:justify-start lg:px-2 lg:pb-4">
          <ClubBadge club={club} size={34} />
          <div className="hidden min-w-0 lg:block">
            <div className="truncate font-serif text-[17px] font-bold leading-tight">{club.nick}</div>
            <div className="truncate text-xs text-sage">{club.name}</div>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2 lg:justify-start lg:gap-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-md text-[10px] font-medium lg:h-11 lg:w-auto lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm ${
                  active ? 'bg-railhi text-paper lg:shadow-[inset_3px_0_0_#D2B074]' : 'text-[#C9C2AE]'
                }`}
              >
                {t.icon}
                <span className="lg:hidden">{t.label}</span>
                <span className="hidden lg:inline">{t.long}</span>
                {t.id === 'biuro' && unread > 0 && (
                  <span className="absolute right-1 top-1 rounded-full bg-red px-1.5 font-mono text-[10px] font-bold text-white lg:static lg:ml-auto">{unread}</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="hidden border-t border-line px-2 pt-4 lg:block">
          <div className="lbl text-brass">Sezon {season}</div>
          <div className="mt-1.5 text-[13px] text-sage">
            Ekstraliga{round ? ` · ${round}. kolejka` : ''}
            <br />
            {formatWeekDate(game.seasonYear, game.week)}
          </div>
        </div>
      </nav>

      <div className="pl-[72px] lg:pl-[232px]">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-6 gap-y-2 bg-felt/95 px-4 pb-2 pt-3 backdrop-blur lg:static lg:bg-transparent sm:px-6 lg:px-8 lg:pt-7">
          <div className="min-w-0 flex-1">
            <div className="lbl hidden truncate text-brass lg:block">Gabinet dyrektora sportowego · {phaseName(game.week)}</div>
            <h1 className="m-0 font-serif text-lg font-medium whitespace-nowrap text-paper sm:text-2xl lg:mt-1 lg:text-[34px]">Dzień dobry, Dyrektorze.</h1>
            <div className="whitespace-nowrap text-[11px] text-sage lg:hidden">
              tydz. {game.week} · {formatWeekDate(game.seasonYear, game.week)}
              {round ? ` · ${round}. kolejka` : ''}
            </div>
          </div>
          <div className="hidden text-right lg:block">
            <div className="lbl text-sage">Budżet transferowy</div>
            <div className="mt-1 font-mono text-base lg:text-lg">{formatMoney(club.finances.transferBudget)}</div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="lbl text-sage">Płace / limit</div>
            <div className="mt-1 font-mono text-base lg:text-lg">
              {formatMoney(bill).replace(' zł', '')} / {formatMoney(club.finances.wageLimit)}
            </div>
          </div>
          <div className="text-right">
            <div className="lbl text-sage">Zarząd</div>
            <div className="mt-1 font-mono text-base text-brass lg:text-lg">{Math.round(game.boardTrust)}%</div>
          </div>
          <button
            type="button"
            disabled={busy || done}
            onClick={advance}
            className="min-h-11 rounded bg-brass px-5 font-semibold text-felt active:brightness-95 disabled:opacity-40"
          >
            {done ? (game.sacked ? 'Koniec kariery' : 'Koniec sezonu') : busy ? 'Symulacja…' : 'Zakończ tydzień →'}
          </button>
        </header>
        <main className="px-4 pb-10 sm:px-6 lg:px-8">
          {tab === 'biuro' && <Office />}
          {tab === 'kadra' && <Squad />}
          {tab === 'rynek' && <Market />}
          {tab === 'klub' && <ClubTab />}
          {tab === 'liga' && <League />}
        </main>
      </div>
      <Overlays />
    </div>
  );
}
