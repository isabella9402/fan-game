// Fingers, mouse and wheel on the street. A tap is an order; two fingers moving apart or together
// zoom, one level at a time, while they move.
import type { Tap } from '../world';

export interface Street {
  /** What a tap at this place on the page would order; undefined while the street is asleep. */
  aim(x: number, y: number): Tap | undefined;
  /** Gives the order and returns the way back from it. */
  order(what: Tap): () => void;
  zoom(): number;
  /** One level closer (1) or farther (-1); false at either end. */
  step(by: 1 | -1): boolean;
}

/** The gap between two fingers changes this much (CSS px) before they are a pinch. */
const PINCH_PX = 20;
/** Past half a level before it flips, so a finger held at a boundary does not flicker. */
const FLIP = 0.6;
/** A first finger this fresh when the second lands was never meant as a walk order. */
const TOGETHER_MS = 500;
/** A tap beside a resting finger: short, and it stays where it landed. */
const TAP_MS = 600;
const TAP_PX = 20;

interface Finger {
  x: number;
  y: number;
  from: [number, number];
  at: number;
  /** An order not yet given: another finger was already down. */
  waiting?: Tap;
  undo?: () => void;
  /** This finger's order, taken back while we wait to see whether it was half of a pinch. */
  held?: Tap;
  what: Tap;
}

export function fingers(canvas: HTMLElement, street: Street) {
  const down = new Map<number, Finger>();
  /** The gap when the pair formed, and once it is a pinch, what it is measured against. */
  let gap = 0;
  let pinch: { gap: number; zoom: number } | null = null;

  const spread = () => {
    const [a, b] = [...down.values()];
    return Math.hypot(a!.x - b!.x, a!.y - b!.y);
  };

  function pair() {
    pinch = null;
    if (down.size > 1) gap = spread();
  }

  /** Not a pinch after all: the order held back is given. */
  function release(finger: Finger) {
    if (finger.held) street.order(finger.held);
    finger.held = undefined;
  }

  function start(e: PointerEvent) {
    e.preventDefault();
    // A button left focused would take the next Space.
    (document.activeElement as HTMLElement | null)?.blur();
    if (e.button > 0) return;
    const what = street.aim(e.clientX, e.clientY);
    if (!what) return;
    if (e.pointerType === 'mouse') {
      street.order(what);
      return;
    }
    // The first touch on the glass: anything still listed was never reported as lifted.
    if (e.isPrimary) down.clear();
    const finger: Finger = { x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], at: e.timeStamp, what };
    if (down.size === 0) finger.undo = street.order(what);
    else finger.waiting = what;
    down.set(e.pointerId, finger);
    if (down.size !== 2) return;
    pair();
    // Fingers landing close together may be a pinch: she does not set off while that is open.
    const [first] = [...down.values()];
    if (first!.undo && finger.at - first!.at <= TOGETHER_MS) {
      first!.undo();
      first!.undo = undefined;
      first!.held = first!.what;
    }
  }

  function move(e: PointerEvent) {
    const finger = down.get(e.pointerId);
    if (!finger) return;
    [finger.x, finger.y] = [e.clientX, e.clientY];
    if (down.size < 2) return;
    const now = spread();
    if (!pinch) {
      if (Math.abs(now - gap) <= PINCH_PX) return;
      pinch = { gap: Math.max(gap, 40), zoom: street.zoom() };
      // After a pinch none of these fingers orders anything, resting or lifting.
      for (const each of down.values()) each.undo = each.waiting = each.held = undefined;
    }
    const wanted = (pinch.zoom * now) / pinch.gap;
    for (const by of [1, -1] as const)
      while ((wanted - street.zoom()) * by >= FLIP)
        if (!street.step(by)) {
          // At an end: measure from here, so that turning back answers at once.
          pinch.gap = (now * pinch.zoom) / street.zoom();
          return;
        }
  }

  function end(e: PointerEvent) {
    const finger = down.get(e.pointerId);
    if (!finger) return;
    down.delete(e.pointerId);
    pair();
    const short = e.timeStamp - finger.at <= TAP_MS;
    const stayed = Math.hypot(e.clientX - finger.from[0], e.clientY - finger.from[1]) <= TAP_PX;
    if (e.type !== 'pointerup') return;
    if (finger.waiting && short && stayed) {
      // The later tap wins over anything held.
      for (const each of down.values()) each.held = undefined;
      street.order(finger.waiting);
    } else {
      release(finger);
      for (const each of down.values()) release(each);
    }
  }

  // The wheel: a notch is a step; a trackpad's stream of small moves adds up to one, then pauses.
  let turned = 0;
  let turnedAt = 0;
  let steppedAt = -1000;
  function wheel(e: WheelEvent) {
    // With ctrl it is the browser's own zoom.
    if (e.ctrlKey) return;
    e.preventDefault();
    if (e.timeStamp - turnedAt > 200 || Math.sign(e.deltaY) !== Math.sign(turned)) turned = 0;
    turnedAt = e.timeStamp;
    if (e.timeStamp - steppedAt < 150) return;
    turned += e.deltaY * (e.deltaMode ? 40 : 1);
    if (Math.abs(turned) < 50) return;
    street.step(turned < 0 ? 1 : -1);
    turned = 0;
    steppedAt = e.timeStamp;
  }

  // Safari zooms the page by its own gestures, whatever the viewport tag says.
  const still = (e: Event) => e.preventDefault();
  const two = (e: TouchEvent) => e.touches.length > 1 && e.preventDefault();
  const loud = { passive: false } as const;
  const gestures = ['gesturestart', 'gesturechange', 'gestureend'];

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', wheel, loud);
  for (const name of gestures) document.addEventListener(name, still, loud);
  document.addEventListener('touchmove', two, loud);

  return {
    /** Forget fingers that will not be heard of again. */
    letGo() {
      down.clear();
      pinch = null;
    },
    dispose() {
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', end);
      canvas.removeEventListener('wheel', wheel);
      for (const name of gestures) document.removeEventListener(name, still);
      document.removeEventListener('touchmove', two);
    },
  };
}
