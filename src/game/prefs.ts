// What the player likes, kept apart from the save: restarting the stage does not forget it.
import type { Lang } from '../engine/text';

const LANG = 'fangame.ui.lang';
const ZOOM = 'fangame.ui.zoom';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}

/** Null until the player has chosen: the first screen asks. */
export function loadLang(): Lang | null {
  const stored = read(LANG);
  return stored === 'en' || stored === 'ko' ? stored : null;
}
export const saveLang = (lang: Lang) => write(LANG, lang);

/** Art pixels across, as the player left it, outdoors and indoors apart. */
export type Zooms = { out?: number; in?: number };

export function loadZooms(): Zooms {
  try {
    const value = JSON.parse(read(ZOOM) ?? '{}') as Zooms;
    const sane = (v: unknown) => (typeof v === 'number' && v >= 64 && v <= 960 ? v : undefined);
    return { out: sane(value.out), in: sane(value.in) };
  } catch {
    return {};
  }
}
export const saveZooms = (zooms: Zooms) => write(ZOOM, JSON.stringify(zooms));
