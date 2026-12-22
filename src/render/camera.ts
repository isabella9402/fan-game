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

export function fitScreen(frameW: number, frameH: number, dpr: number, viewArtPx: number, insets: Insets): Screen {
  // Floor: at least viewArtPx art pixels stay visible across.
  const zoom = Math.max(1, Math.floor((frameW * dpr) / viewArtPx + 1e-6));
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

/** Where the canvas starts on the map (device pixels) to keep `focus` (art pixels) clear. */
export function cameraFor(screen: Screen, focus: [number, number], map: [number, number]): [number, number] {
  const { zoom, width, height, insetTop, insetBottom } = screen;
  return [
    axis(Math.round(focus[0] * zoom), map[0] * zoom, width, 0, width),
    axis(Math.round(focus[1] * zoom), map[1] * zoom, height, insetTop, height - insetBottom),
  ];
}
