// The view the player chose, kept as tiles across so that it still makes sense on another screen.
import { TILE } from '../world/types';

const KEY = 'fangame.walk.zoom';

/** Art pixels to show across, or undefined when nothing sensible is stored. */
export function loadView(): number | undefined {
  try {
    const tiles = Number(localStorage.getItem(KEY));
    return tiles >= 4 && tiles <= 60 ? tiles * TILE : undefined;
  } catch {
    return undefined;
  }
}

export function saveView(view: number) {
  try {
    localStorage.setItem(KEY, String(view / TILE));
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}
