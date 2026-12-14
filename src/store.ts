// App state: the current GameState plus UI navigation. Every change to the game
// goes through a pure engine function on a cloned state, then autosaves.
import { create } from 'zustand';
import { del, get, set } from 'idb-keyval';
import { generateWorld } from './engine/worldgen';
import { advanceWeek, hireCoach, startCareer } from './engine/season';
import type { GameState } from './engine/types';

const SAVE_KEY = 'hof-save-v1';

export type Tab = 'biuro' | 'kadra' | 'rynek' | 'klub' | 'liga';

export type Overlay =
  | { kind: 'player'; id: string }
  | { kind: 'report'; fixtureId: string }
  | { kind: 'message'; id: string }
  | { kind: 'coaches' }
  | null;

interface Store {
  loaded: boolean;
  hasSave: boolean;
  game: GameState | null;
  /** World generated but club not chosen yet. */
  draft: GameState | null;
  tab: Tab;
  overlay: Overlay;
  busy: boolean;
  init: () => Promise<void>;
  continueSaved: () => Promise<void>;
  newWorld: (seed: number) => void;
  chooseClub: (clubId: string) => void;
  advance: () => void;
  hire: (coachId: string) => void;
  markRead: (id: string) => void;
  setTab: (t: Tab) => void;
  open: (o: Overlay) => void;
  quit: () => Promise<void>;
  importSave: (json: string) => void;
}

const clone = <T,>(v: T): T => structuredClone(v);

// Storage can be missing (e.g. sandboxed viewers): the game still runs, it just won't remember.
async function persist(game: GameState | null) {
  try {
    if (game) await set(SAVE_KEY, game);
  } catch {
    /* no persistent storage here */
  }
}

async function load(): Promise<GameState | undefined> {
  try {
    return await get<GameState>(SAVE_KEY);
  } catch {
    return undefined;
  }
}

export const useStore = create<Store>((setS, getS) => ({
  loaded: false,
  hasSave: false,
  game: null,
  draft: null,
  tab: 'biuro',
  overlay: null,
  busy: false,

  init: async () => {
    const saved = await load();
    setS({ loaded: true, hasSave: !!saved });
  },

  continueSaved: async () => {
    const saved = await load();
    if (saved) setS({ game: saved, tab: 'biuro', overlay: null });
  },

  newWorld: (seed) => setS({ draft: generateWorld(seed) }),

  chooseClub: (clubId) => {
    const draft = getS().draft;
    if (!draft) return;
    const game = startCareer(clone(draft), clubId);
    setS({ game, draft: null, tab: 'biuro', overlay: null, hasSave: true });
    void persist(game);
  },

  advance: () => {
    const { game, busy } = getS();
    if (!game || busy) return;
    setS({ busy: true });
    // Let the button render its busy state before the (fast) simulation runs.
    setTimeout(() => {
      const next = advanceWeek(clone(game));
      const report = next.fixtures.find(
        (f) => f.week === game.week && f.result?.report && (f.homeId === next.userClubId || f.awayId === next.userClubId),
      );
      setS({ game: next, busy: false, overlay: report ? { kind: 'report', fixtureId: report.id } : getS().overlay });
      void persist(next);
    }, 30);
  },

  hire: (coachId) => {
    const { game } = getS();
    if (!game) return;
    const next = hireCoach(clone(game), coachId);
    setS({ game: next, overlay: null });
    void persist(next);
  },

  markRead: (id) => {
    const { game } = getS();
    if (!game) return;
    const next = { ...game, inbox: game.inbox.map((m) => (m.id === id ? { ...m, read: true } : m)) };
    setS({ game: next });
    void persist(next);
  },

  setTab: (tab) => setS({ tab, overlay: null }),
  open: (overlay) => setS({ overlay }),

  quit: async () => {
    try {
      await del(SAVE_KEY);
    } catch {
      /* nothing stored */
    }
    setS({ game: null, draft: null, hasSave: false, overlay: null, tab: 'biuro' });
  },

  importSave: (json) => {
    const game = JSON.parse(json) as GameState;
    if (game.version !== 1 || !Array.isArray(game.clubs)) throw new Error('To nie jest zapis tej gry.');
    setS({ game, draft: null, tab: 'biuro', overlay: null, hasSave: true });
    void persist(game);
  },
}));

export function exportSave(game: GameState) {
  const blob = new Blob([JSON.stringify(game)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hof-zapis-${game.seasonYear}-t${game.week}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copySave(game: GameState): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(JSON.stringify(game));
    return true;
  } catch {
    return false;
  }
}
