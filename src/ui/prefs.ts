// Settings and prototype measurements. Kept apart from the save: the UI never edits that.
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';

const KEY = 'fangame.proto.ui';
const MAX_RUNS = 10; // an owner session is a few runs; keep the stored list small

export interface TicketStat {
  week: number;
  result?: 'won' | 'lost' | 'friend' | 'faked';
  reason?: string;
  /** Why your own machine failed before Jo's tab. */
  ownReason?: string;
  number?: number;
  captchaS?: number;
  firstTapS?: number;
  hitTaken?: number;
  /** What the result screen said, to read again. */
  text?: string[];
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

/** One entry per rush; a reload of the result screen writes the same facts again. */
export function noteTicket(stat: TicketStat) {
  editRun((run) => ({ ...run, tickets: [...run.tickets.filter((t) => t.week !== stat.week), stat] }));
}
