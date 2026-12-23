// The world on a canvas, shared by the walk test and the game: sizes, camera, the fixed-step loop,
// fingers and keys. What a tap or an arrival means is the page's own business, given as hooks.
import { feet, frame, free, hit, tap, tick, TILE, type AreaData, type Dir, type Tap, type Tile, type World, type WorldEvent } from '../world';
import { cameraFor, fitScreen, zoomRange, type Screen } from '../render/camera';
import { draw, type Actor, type Art, type Extra } from '../render/renderer';
import { DESKTOP, SIDEWAYS } from './media';
import { fingers } from './touch';

export const STEP_MS = 1000 / 60;
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const DELTA: Record<Dir, Tile> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export interface ViewParts {
  stage: HTMLElement;
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
}

export interface ViewHooks {
  world(): World;
  art(): Art;
  /** Nothing moves and no order is taken; the picture stays. */
  paused?(): boolean;
  /** Art pixels to show across a frame `across` device pixels wide. */
  view(across: number): number;
  /** Told of the view each time the player zooms. */
  keep?(view: number): void;
  /** CSS pixels of the frame covered at the top and the bottom. */
  insets(height: number): { top: number; bottom: number };
  /** Elements whose size changes the insets. */
  watch: HTMLElement[];
  /** Before a walk or a talk is ordered. */
  walking?(): void;
  /** Called before an order; what it returns takes the page's part of it back (a pinch). */
  keeping?(): () => void;
  event?(event: WorldEvent): void;
  /** After every frame drawn; `drawn` holds everyone's soles in art pixels. */
  placed?(drawn: ReadonlyMap<string, [number, number]>): void;
  extras?(): Extra[] | undefined;
  /** After the frame's work, with the milliseconds since the last one. */
  ticked?(now: number, ms: number): void;
  /** What E or Space would use: a person's or a thing's id. */
  nearby?(): Tap | undefined;
  /** Someone with nothing to say: a tap on them is a tap on the ground there. */
  silent?(id: string): boolean;
}

/** The person within reach of the player, closest first. */
export function personNearby(world: World): Tap | undefined {
  const [x, y] = world.player.tile;
  let best: string | null = null;
  let distance = 2.5;
  for (const other of world.people) {
    const [ox, oy] = other.next ?? other.tile;
    const d = Math.hypot(ox - x, oy - y);
    if (d < distance) [best, distance] = [other.id, d];
  }
  return best ? { kind: 'person', id: best } : undefined;
}

const sizeOf = (area: AreaData): [number, number] => [area.rows[0]!.length * TILE, area.rows.length * TILE];

export function createView(parts: ViewParts, hooks: ViewHooks) {
  const { stage, frame: box, canvas } = parts;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  let screen: Screen | null = null;
  /** Device pixels across the frame. */
  let across = 0;
  let camera: [number, number] = [0, 0];
  let marker: Tile | null = null;
  /** Where everyone was one step ago. */
  let before = new Map<string, [number, number]>();
  let drawn = new Map<string, [number, number]>();
  let raf = 0;
  let last = 0;
  let acc = 0;
  let frames = 0;
  let disposed = false;
  /** A paused picture is drawn again only when something about it changed. */
  let stale = true;
  const held: Dir[] = [];

  // ---------- sizes ----------

  function layout() {
    const dpr = window.devicePixelRatio || 1;
    const desktop = window.matchMedia(DESKTOP).matches;
    const w = desktop ? 390 : stage.clientWidth;
    const h = desktop ? Math.min(844, stage.clientHeight - 16) : stage.clientHeight;
    if (!w || !h) return;
    // The frame starts on a whole device pixel, or the browser would resample the canvas.
    const snap = (v: number) => Math.round(v * dpr) / dpr;
    Object.assign(box.style, {
      left: `${snap((stage.clientWidth - w) / 2)}px`,
      top: `${snap((stage.clientHeight - h) / 2)}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
    box.classList.toggle('desktop', desktop);
    across = w * dpr;
    screen = fitScreen(w, h, dpr, hooks.view(across), hooks.insets(h));
    canvas.width = screen.width;
    canvas.height = screen.height;
    canvas.style.width = `${screen.width / dpr}px`;
    canvas.style.height = `${screen.height / dpr}px`;
    // Between the same two steps as the last frame: nobody hops when the size changes.
    render(Math.min(1, acc / STEP_MS));
  }

  /** The levels of this screen, and wherever the view asked for has put it. */
  function levels(): [number, number] {
    const [low, high] = zoomRange(across);
    return [Math.min(low, screen!.zoom), Math.max(high, screen!.zoom)];
  }

  function step(by: 1 | -1): boolean {
    if (!screen) return false;
    const [low, high] = levels();
    const zoom = screen.zoom + by;
    if (zoom < low || zoom > high) return false;
    hooks.keep?.(across / zoom);
    layout();
    return true;
  }

  // ---------- drawing ----------

  function position(id: string, now: [number, number], alpha: number): [number, number] {
    const was = before.get(id);
    // A jump (a restart) is not something to slide across.
    if (!was || Math.abs(was[0] - now[0]) + Math.abs(was[1] - now[1]) > TILE) return now;
    return [was[0] + (now[0] - was[0]) * alpha, was[1] + (now[1] - was[1]) * alpha];
  }

  function render(alpha: number) {
    if (!screen) return;
    const world = hooks.world();
    const art = hooks.art();
    drawn = new Map();
    const actors: Actor[] = [world.player, ...world.people].map((walker) => {
      const [x, y] = position(walker.id, feet(walker), alpha);
      drawn.set(walker.id, [x, y]);
      return { sprite: walker.sprite, x, y, ...frame(walker) };
    });
    const [px, py] = drawn.get(world.player.id)!;
    camera = cameraFor(screen, [px, py - 16], sizeOf(world.area), py + 8);
    const followed = world.target ? drawn.get(world.target) : undefined;
    draw(ctx, screen, art, {
      area: world.area,
      actors,
      camera,
      marker: followed ?? (marker && [marker[0] * TILE + TILE / 2, marker[1] * TILE + 13]),
      extras: hooks.extras?.(),
    });
    stale = art.pending > 0;
    hooks.placed?.(drawn);
  }

  /** Art pixels to CSS pixels inside the frame. */
  const toFrame = (x: number, y: number): [number, number] => [
    (x * screen!.zoom - camera[0]) / screen!.dpr,
    (y * screen!.zoom - camera[1]) / screen!.dpr,
  ];

  // ---------- orders ----------

  function walkTo(what: Tap) {
    hooks.walking?.();
    tap(hooks.world(), what);
  }

  /**
   * One order by tap or test: the marker is in the very next frame. Time is not touched. Returns
   * the way back, for the finger that turns out to be half of a pinch: an earlier walk goes on,
   * a player who was standing stops after the step she is in.
   */
  function order(what: Tap): () => void {
    const walked = hooks.world();
    const { player } = walked;
    const was = { to: player.path.at(-1) ?? player.next, target: walked.target, marker };
    const back = hooks.keeping?.();
    walkTo(what);
    marker = player.path.at(-1) ?? player.next;
    stale = true;
    return () => {
      if (hooks.world() !== walked) return;
      if (was.to) tap(walked, was.target ? { kind: 'person', id: was.target } : { kind: 'walk', tile: was.to });
      else {
        player.path.length = 0;
        walked.target = null;
      }
      marker = was.to ? was.marker : null;
      back?.();
    };
  }

  function steer() {
    const dir = held.at(-1);
    const world = hooks.world();
    const { player } = world;
    if (!dir || player.path.length || (player.next && player.progress < 0.5)) return;
    const [x, y] = player.next ?? player.tile;
    const to: Tile = [x + DELTA[dir][0], y + DELTA[dir][1]];
    // A door is a tile like any other to a key, so free() is all it takes.
    if (free(world, ...to)) {
      walkTo({ kind: 'walk', tile: to });
      marker = null;
    } else if (!player.next) player.dir = dir;
  }

  // ---------- the loop ----------

  const feetOf = () => {
    const world = hooks.world();
    return new Map([world.player, ...world.people].map((w) => [w.id, feet(w)]));
  };

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const ms = Math.max(0, now - last);
    last = now;
    frames++;
    if (window.devicePixelRatio !== screen?.dpr) layout();
    if (hooks.paused?.()) {
      acc = 0;
      held.length = 0;
      before.clear();
      if (stale) render(1);
      return;
    }
    acc += Math.min(250, ms);
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      steer();
      if (acc < STEP_MS) before = feetOf();
      for (const event of tick(hooks.world(), STEP_MS)) {
        if (event.type === 'arrived') marker = null;
        hooks.event?.(event);
        // The page may have put up a dialogue or another world.
        if (hooks.paused?.()) acc = 0;
      }
    }
    render(Math.min(1, acc / STEP_MS));
    hooks.ticked?.(now, ms);
  }

  const sideways = window.matchMedia(SIDEWAYS);
  function setRunning() {
    const run = !document.hidden && !sideways.matches && !disposed;
    if (run && !raf) {
      // Time away is not time walked.
      last = performance.now();
      acc = 0;
      layout();
      raf = requestAnimationFrame(loop);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      held.length = 0;
      touch.letGo();
    }
  }

  // ---------- input ----------

  /** A place on the page, as an order. */
  function aim(clientX: number, clientY: number): Tap | undefined {
    if (!screen || !raf || hooks.paused?.()) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * screen.dpr + camera[0]) / screen.zoom;
    const y = ((clientY - rect.top) * screen.dpr + camera[1]) / screen.zoom;
    const what = hit(hooks.world(), x, y, screen.zoom / screen.dpr);
    if (what.kind !== 'person' || !hooks.silent?.(what.id)) return what;
    return { kind: 'walk', tile: [Math.floor(x / TILE), Math.floor(y / TILE)] };
  }
  const touch = fingers(canvas, { aim, order, zoom: () => screen?.zoom ?? 1, step });

  function keydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || hooks.paused?.() || e.target instanceof HTMLInputElement) return;
    if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
      e.preventDefault();
      step(e.key === '+' || e.key === '=' ? 1 : -1);
      return;
    }
    const dir = KEYS[e.code];
    if (dir) {
      e.preventDefault();
      if (!e.repeat) {
        // The key takes over from a tap: finish this step, drop the rest.
        const world = hooks.world();
        world.player.path.length = 0;
        world.target = null;
        marker = null;
      }
      if (!held.includes(dir)) held.push(dir);
      // Space belongs to a button reached with Tab; E never does.
    } else if (e.code === 'KeyE' || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement))) {
      e.preventDefault();
      const near = !e.repeat && (hooks.nearby ? hooks.nearby() : personNearby(hooks.world()));
      if (near) order(near);
    }
  }
  function keyup(e: KeyboardEvent) {
    const at = held.indexOf(KEYS[e.code]!);
    if (at >= 0) held.splice(at, 1);
  }
  const letGo = () => (held.length = 0);
  // iOS still drags the page without this. A list inside a panel may still be scrolled.
  const still = (e: Event) => {
    if (!(e.target as Element).closest?.('.scroll')) e.preventDefault();
  };

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', letGo);
  stage.addEventListener('touchmove', still, { passive: false });
  document.addEventListener('visibilitychange', setRunning);
  sideways.addEventListener('change', setRunning);
  const observer = new ResizeObserver(layout);
  for (const el of [stage, ...hooks.watch]) observer.observe(el);

  return {
    start: setRunning,
    layout,
    render,
    order,
    step,
    toFrame,
    levels,
    screen: () => screen,
    camera: () => camera,
    drawn: () => drawn,
    running: () => !!raf,
    frames: () => frames,
    /** Something outside the world changed the picture. */
    touched: () => (stale = true),
    /** Another world: nothing to slide from, nowhere marked. */
    reset() {
      before = new Map();
      marker = null;
      held.length = 0;
      stale = true;
    },
    dispose() {
      disposed = true;
      setRunning();
      observer.disconnect();
      touch.dispose();
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', letGo);
      stage.removeEventListener('touchmove', still);
      document.removeEventListener('visibilitychange', setRunning);
      sideways.removeEventListener('change', setRunning);
    },
  };
}
