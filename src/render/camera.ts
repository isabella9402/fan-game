// Sizes and the camera, in device pixels. Art pixels are only ever scaled by a whole number, and
// nothing is placed between device pixels, so nothing blurs or shimmers.

export interface Insets {
  /** CSS pixels of the frame covered by the bar at the top and the buttons at the bottom. */
  top: number;
  bottom: number;
}

export interface Screen {
  dpr: number;
  /** Device pixels per art pixel. */
  zoom: number;
  /** Canvas size in device pixels: whole art pixels, covering the frame. */
  width: number;
  height: number;
  insetTop: number;
  insetBottom: number;
}

/**
 * Whole art pixels that cover `length` device pixels, and whose CSS size is a whole number too:
 * browsers round a fraction like 2534/3 CSS px, which would resample the whole canvas.
 */
function cover(length: number, zoom: number, dpr: number): number {
  const step = zoom * (Number.isInteger(dpr) ? dpr : 1);
  return Math.ceil(length / step - 1e-6) * step;
}

/** The default view: 16 tiles across. */
export const VIEW_ART_PX = 256;
/** How far a whole-number zoom may stray from the asked view: 11 to 17 tiles when 16 are asked. */
const NARROWEST = 11 / 16;
const WIDEST = 17 / 16;

/**
 * Device pixels per art pixel: the whole number whose visible width is nearest to `view`, within
 * the bounds. A screen too small for any whole number to fall inside them takes the nearest.
 */
export function zoomFor(across: number, view: number): number {
  const off = (zoom: number) => {
    const seen = across / zoom;
    const outside = seen < view * NARROWEST - 1e-6 || seen > view * WIDEST + 1e-6;
    return Math.abs(seen - view) + (outside ? across : 0);
  };
  const low = Math.max(1, Math.floor(across / view));
  return off(low + 1) < off(low) ? low + 1 : low;
}

/** How close and how far the player may go: about 8 and about 28 tiles across. */
const CLOSEST_VIEW = 8 * 16;
const FARTHEST_VIEW = 28 * 16;

/** The lowest and highest zoom: whole numbers whose visible widths are nearest to those two. */
export function zoomRange(across: number): [number, number] {
  const nearest = (view: number) => {
    const low = Math.max(1, Math.floor(across / view));
    return Math.abs(across / (low + 1) - view) < Math.abs(across / low - view) ? low + 1 : low;
  };
  return [nearest(FARTHEST_VIEW), nearest(CLOSEST_VIEW)];
}

export function fitScreen(frameW: number, frameH: number, dpr: number, viewArtPx: number, insets: Insets): Screen {
  const zoom = zoomFor(frameW * dpr, viewArtPx);
  return {
    dpr,
    zoom,
    width: cover(frameW * dpr, zoom, dpr),
    height: cover(frameH * dpr, zoom, dpr),
    insetTop: Math.round(insets.top * dpr),
    insetBottom: Math.round(insets.bottom * dpr),
  };
}

/** `focus` sits in the middle of the clear span, but the screen never looks past the map. */
function axis(focus: number, map: number, size: number, start: number, end: number): number {
  // A map smaller than the screen sits in its middle.
  if (map <= size) return Math.round((map - size) / 2);
  return Math.round(Math.min(map - size, Math.max(0, focus - (start + end) / 2)));
}

/**
 * Where the canvas starts on the map (device pixels) to keep `focus` (art pixels) clear. Near the
 * bottom edge the view goes on below the map, by no more than the buttons cover, so that `soles`
 * (art pixels) never slips under them.
 */
export function cameraFor(screen: Screen, focus: [number, number], map: [number, number], soles: number): [number, number] {
  const { zoom, width, height, insetTop, insetBottom } = screen;
  const x = axis(Math.round(focus[0] * zoom), map[0] * zoom, width, 0, width);
  const y = axis(Math.round(focus[1] * zoom), map[1] * zoom, height, insetTop, height - insetBottom);
  const need = Math.round(soles * zoom) - (height - insetBottom);
  const lowest = map[1] * zoom - height + insetBottom;
  return [x, map[1] * zoom > height ? Math.max(y, Math.min(need, lowest)) : y];
}
