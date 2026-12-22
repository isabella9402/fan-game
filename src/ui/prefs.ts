// Settings and prototype measurements. Kept apart from the save: the UI never edits that.
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';

const KEY = 'fangame.proto.ui';
const MAX_RUNS = 10; // an owner session is a few runs; keep the stored list small

export interface TicketStat {
  week: number;
  result?: 'won' | 'lost' | 'friend' | 'faked';
  offsetMs?: number;
}
export interface Run {
  started: number;
  weeks: Record<number, number>;
  tickets: TicketStat[];
}
interface Prefs {
  relaxed: boolean;
  muted: boolean;
  runs: Run[];
}

const DEFAULTS: Prefs = { relaxed: false, muted: false, runs: [] };

function load(): Prefs {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    return { ...DEFAULTS, ...data, runs: Array.isArray(data.runs) ? data.runs : [] };
  } catch {
    return DEFAULTS;
  }
}

export const prefs = createStore<Prefs>()(load);
prefs.subscribe((state) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Blocked storage: the settings just last for this visit.
  }
});

export const usePrefs = <T>(select: (p: Prefs) => T): T => useStore(prefs, select);

const newRun = (): Run => ({ started: Date.now(), weeks: {}, tickets: [] });

export const startRun = () => prefs.setState((p) => ({ runs: [...p.runs, newRun()].slice(-MAX_RUNS) }));

function editRun(edit: (run: Run) => Run) {
  prefs.setState((p) => {
    const run = p.runs.at(-1) ?? newRun();
    return { runs: [...p.runs.slice(0, -1), edit(run)] };
  });
}

export const addWeekTime = (week: number, seconds: number) =>
  editRun((run) => ({ ...run, weeks: { ...run.weeks, [week]: (run.weeks[week] ?? 0) + seconds } }));

export function noteTicket(stat: TicketStat) {
  const old = prefs.getState().runs.at(-1)?.tickets.find((t) => t.week === stat.week);
  // A reload shows the same result again; do not let it overwrite "faked".
  if (old?.result === 'faked' && stat.result === 'lost') return;
  editRun((run) => ({
    ...run,
    tickets: [...run.tickets.filter((t) => t.week !== stat.week), { ...old, ...stat }],
  }));
}

export const formatOffset = (ms: number) => `${Math.abs(Math.round(ms))} ms ${ms < 0 ? 'early' : 'late'}`;

/** For the player: big misses read better in seconds. */
export const sayOffset = (ms: number) =>
  Math.abs(ms) < 1000 ? formatOffset(ms) : `${(Math.abs(ms) / 1000).toFixed(1)} s ${ms < 0 ? 'early' : 'late'}`;
