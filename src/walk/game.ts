// The walk loop: feeds taps and keys to the world, steps it in fixed steps, draws between the
// last two, and moves the bubble. Everything per frame stays out of React.
import { collisionGrid } from '../world/grid';
import { BUBBLES, CAST, createWorld, feet, frame, free, hit, STREET, tap, tick, TILE, type Dir, type Tap, type Tile, type World } from '../world';
import { cameraFor, fitScreen, zoomRange, type Screen } from '../render/camera';
import { draw, loadArt, type Actor, type Art } from '../render/renderer';
import { fontPending } from './font';
import { DESKTOP, SIDEWAYS } from './media';
import type { Lang } from './strings';
import { fingers } from './touch';

const STEP_MS = 1000 / 60;
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const DELTA: Record<Dir, Tile> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export interface Parts {
  stage: HTMLElement;
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
  top: HTMLElement;
  /** Fades once the player has given an order. */
  hint: HTMLElement;
  bottom: HTMLElement;
  bubble: HTMLElement;
  fps: HTMLElement | null;
}

export interface Options {
  lang: Lang;
  /** Art pixels to show across, as near as a whole zoom allows. */
  view: number;
  /** People besides the player; undefined: the cast's own count. */
  crowd: number | undefined;
  test: boolean;
  /** Told of the view each time the player zooms. */
  keep?: (view: number) => void;
}

export function startWalk(parts: Parts, options: Options) {
  const { stage, frame: box, canvas, top, hint, bottom, bubble } = parts;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const grid = collisionGrid(STREET);
  const mapSize: [number, number] = [grid.width * TILE, grid.height * TILE];
  const lines = new Map(BUBBLES.map((line) => [line.id, line]));
  const seed = () => (options.test ? 7 : Date.now() >>> 0);
  const fresh = () => createWorld(STREET, CAST, BUBBLES, seed(), options.crowd);

  let world: World = fresh();
  let lang = options.lang;
  const art: Art = loadArt(STREET);
  let screen: Screen | null = null;
  /** Art pixels asked across; the player's zoom changes it. */
  let view = options.view;
  /** Device pixels across the frame. */
  let across = 0;
  let camera: [number, number] = [0, 0];
  let marker: Tile | null = null;
  /** Where everyone was one step ago. */
  let before = new Map<string, [number, number]>();
  let raf = 0;
  let last = 0;
  let acc = 0;
  let frames = 0;
  let disposed = false;
  const held: Dir[] = [];
  const walkTimes: number[] = [];
  let fpsShown = 0;
  let said = '';
  let bubbleSize: [number, number] = [0, 0];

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
    screen = fitScreen(w, h, dpr, view, {
      top: top.offsetTop + top.offsetHeight,
      bottom: h - bottom.offsetTop,
    });
    canvas.width = screen.width;
    canvas.height = screen.height;
    canvas.style.width = `${screen.width / dpr}px`;
    canvas.style.height = `${screen.height / dpr}px`;
    said = '';
    // Between the same two steps as the last frame: nobody hops when the size changes.
    render(Math.min(1, acc / STEP_MS));
  }

  /** The levels of this screen, and wherever `?view=` has put it. */
  function levels(): [number, number] {
    const [low, high] = zoomRange(across);
    return [Math.min(low, screen!.zoom), Math.max(high, screen!.zoom)];
  }

  function step(by: 1 | -1): boolean {
    if (!screen) return false;
    const [low, high] = levels();
    const zoom = screen.zoom + by;
    if (zoom < low || zoom > high) return false;
    view = across / zoom;
    options.keep?.(view);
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

  let drawn = new Map<string, [number, number]>();

  function render(alpha: number) {
    if (!screen) return;
    drawn = new Map();
    const actors: Actor[] = [world.player, ...world.people].map((walker) => {
      const [x, y] = position(walker.id, feet(walker), alpha);
      drawn.set(walker.id, [x, y]);
      return { sprite: walker.sprite, x, y, ...frame(walker) };
    });
    const [px, py] = drawn.get(world.player.id)!;
    camera = cameraFor(screen, [px, py - 16], mapSize, py + 8);
    const followed = world.target ? drawn.get(world.target) : undefined;
    draw(ctx, screen, art, {
      area: STREET,
      actors,
      camera,
      marker: followed ?? (marker && [marker[0] * TILE + TILE / 2, marker[1] * TILE + 13]),
    });
    placeBubble();
  }

  /** Art pixels to CSS pixels inside the frame. */
  const toFrame = (x: number, y: number): [number, number] => [
    (x * screen!.zoom - camera[0]) / screen!.dpr,
    (y * screen!.zoom - camera[1]) / screen!.dpr,
  ];

  function placeBubble() {
    let now = world.bubble;
    const at = now && drawn.get(now.who);
    // A speaker who is off the screen is not heard: the bubble would read as someone else's.
    if (at) {
      const [bx, by] = toFrame(at[0], at[1] - 14);
      if (bx < 0 || bx > box.clientWidth || by < 0 || by > box.clientHeight) now = world.bubble = null;
    }
    // Not shown in one font and then redrawn in another.
    if (!now || !at || fontPending(lang)) {
      bubble.hidden = true;
      said = '';
      return;
    }
    const key = `${now.line}.${lang}.${document.documentElement.className}`;
    if (key !== said) {
      said = key;
      bubble.firstElementChild!.textContent = lines.get(now.line)?.[lang] ?? '';
      bubble.lang = lang;
      bubble.dataset.who = now.who;
      bubble.hidden = false;
      bubbleSize = [bubble.offsetWidth, bubble.offsetHeight];
    }
    const [w, h] = bubbleSize;
    const width = box.clientWidth;
    const [x, head] = toFrame(at[0], at[1] - 36);
    const [, soles] = toFrame(at[0], at[1] + 4);
    const clearTop = top.offsetTop + (hint.classList.contains('gone') ? hint.offsetTop : top.offsetHeight) + 4;
    const fitsAbove = head - h - 10 >= clearTop;
    const fitsBelow = soles + 10 + h <= bottom.offsetTop;
    // Under the speaker when the player is over their head, or when the top bar is in the way.
    const below = now.side === 'above' ? fitsBelow || !fitsAbove : !fitsAbove;
    const left = Math.round(Math.min(width - w - 8, Math.max(8, x - w / 2)));
    const topAt = Math.round(below ? soles + 10 : head - h - 10);
    bubble.classList.toggle('below', below);
    bubble.style.transform = `translate(${left}px, ${topAt}px)`;
    bubble.style.setProperty('--tail', `${Math.min(w - 14, Math.max(14, x - left))}px`);
  }

  // ---------- orders ----------

  /** A new walk ends the conversation, and the hint has done its job. */
  function walkTo(what: Tap) {
    world.bubble = null;
    hint.classList.add('gone');
    tap(world, what);
  }

  /**
   * One order by tap or test: the marker is in the very next frame. Time is not touched. Returns
   * the way back, for the finger that turns out to be half of a pinch: an earlier walk goes on,
   * a player who was standing stops after the step she is in.
   */
  function order(what: Tap): () => void {
    const walked = world;
    const { player } = world;
    const was = {
      to: player.path.at(-1) ?? player.next,
      target: world.target,
      marker,
      bubble: world.bubble,
      gone: hint.classList.contains('gone'),
    };
    walkTo(what);
    marker = player.path.at(-1) ?? player.next;
    return () => {
      if (world !== walked) return;
      if (was.to) tap(world, was.target ? { kind: 'person', id: was.target } : { kind: 'walk', tile: was.to });
      else {
        player.path.length = 0;
        world.target = null;
      }
      marker = was.to ? was.marker : null;
      world.bubble = was.bubble;
      hint.classList.toggle('gone', was.gone);
    };
  }

  function talkNearby() {
    const [x, y] = world.player.tile;
    let best: string | null = null;
    let distance = 2.5;
    for (const other of world.people) {
      const [ox, oy] = other.next ?? other.tile;
      const d = Math.hypot(ox - x, oy - y);
      if (d < distance) [best, distance] = [other.id, d];
    }
    if (best) order({ kind: 'person', id: best });
  }

  function steer() {
    const dir = held.at(-1);
    const { player } = world;
    if (!dir || player.path.length || (player.next && player.progress < 0.5)) return;
    const [x, y] = player.next ?? player.tile;
    const to: Tile = [x + DELTA[dir][0], y + DELTA[dir][1]];
    if (free(world, ...to)) {
      walkTo({ kind: 'walk', tile: to });
      marker = null;
    } else if (!player.next) player.dir = dir;
  }

  // ---------- the loop ----------

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const ms = Math.max(0, now - last);
    last = now;
    frames++;
    if (window.devicePixelRatio !== screen?.dpr) layout();
    acc += Math.min(250, ms);
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      steer();
      if (acc < STEP_MS) before = new Map([world.player, ...world.people].map((w) => [w.id, feet(w)]));
      for (const event of tick(world, STEP_MS)) if (event.type === 'arrived') marker = null;
    }
    render(Math.min(1, acc / STEP_MS));
    measure(now, ms);
  }

  function measure(now: number, ms: number) {
    if (!parts.fps) return;
    if (world.player.next && ms > 0) walkTimes.push(ms);
    if (walkTimes.length > 600) walkTimes.splice(0, walkTimes.length - 600);
    if (now - fpsShown < 500) return;
    fpsShown = now;
    const sorted = [...walkTimes].sort((a, b) => a - b);
    const recent = walkTimes.slice(-30);
    const fps = recent.length ? Math.round((recent.length * 1000) / recent.reduce((a, b) => a + b, 0)) : '-';
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    parts.fps.textContent = `walking: fps ${fps} · p5 ${p95 ? Math.round(1000 / p95) : '-'}`;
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
    if (!screen || !raf) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * screen.dpr + camera[0]) / screen.zoom;
    const y = ((clientY - rect.top) * screen.dpr + camera[1]) / screen.zoom;
    return hit(world, x, y, screen.zoom / screen.dpr);
  }
  const touch = fingers(canvas, { aim, order, zoom: () => screen?.zoom ?? 1, step });

  function keydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
        world.player.path.length = 0;
        world.target = null;
        marker = null;
      }
      if (!held.includes(dir)) held.push(dir);
      // Space belongs to a button reached with Tab; E never does.
    } else if (e.code === 'KeyE' || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement))) {
      e.preventDefault();
      if (!e.repeat) talkNearby();
    }
  }
  function keyup(e: KeyboardEvent) {
    const at = held.indexOf(KEYS[e.code]!);
    if (at >= 0) held.splice(at, 1);
  }
  const letGo = () => (held.length = 0);
  // iOS still drags the page without this.
  const still = (e: Event) => e.preventDefault();

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', letGo);
  stage.addEventListener('touchmove', still, { passive: false });
  document.addEventListener('visibilitychange', setRunning);
  sideways.addEventListener('change', setRunning);
  const observer = new ResizeObserver(layout);
  for (const el of [stage, top, bottom]) observer.observe(el);

  setRunning();
  // A bubble sized before its font arrived is sized again.
  const resize = () => (said = '');
  document.fonts.addEventListener('loadingdone', resize);

  if (options.test) {
    const client = (x: number, y: number) => {
      const rect = box.getBoundingClientRect();
      const [fx, fy] = toFrame(x, y);
      return { x: rect.left + fx, y: rect.top + fy };
    };
    Object.assign(window, {
      __walk: {
        state: () => ({
          running: !!raf,
          frames,
          lang,
          zoom: screen?.zoom,
          levels: screen && levels(),
          /** What the screen shows of the map, in device pixels. */
          view: screen && {
            x: camera[0],
            y: camera[1],
            width: screen.width,
            height: screen.height,
            mapWidth: mapSize[0] * screen.zoom,
            mapHeight: mapSize[1] * screen.zoom,
          },
          dpr: screen?.dpr,
          ms: world.ms,
          people: world.people.length,
          map: [grid.width, grid.height],
          artPending: art.pending,
          tile: world.player.tile,
          moving: !!world.player.next || world.player.path.length > 0,
          bubble: world.bubble && { who: world.bubble.who, line: world.bubble.line, side: world.bubble.side },
          art: { ground: !!art.ground, over: !!art.over, people: !!art.people },
        }),
        /** Average cost of drawing one frame, the pixels read back so the work is really done. */
        drawMs: (times: number) => {
          const from = performance.now();
          for (let i = 0; i < times; i++) {
            render(1);
            ctx.getImageData(0, 0, 1, 1);
          }
          return (performance.now() - from) / times;
        },
        spot: (name: string) => STREET.spots[name],
        spots: () => STREET.spots,
        cast: () => world.people.map((w) => w.id),
        freeTile: (x: number, y: number) => free(world, x, y),
        tileOf: (id: string) => world.people.find((w) => w.id === id)?.tile,
        /** Where on the page to tap for a person's body, or for a tile. */
        personPoint: (id: string) => {
          const [x, y] = feet(world.people.find((w) => w.id === id)!);
          return client(x, y - 14);
        },
        tilePoint: (x: number, y: number) => client(x * TILE + 8, y * TILE + 8),
        go: (x: number, y: number) => order({ kind: 'walk', tile: [x, y] }),
        talk: (id: string) => order({ kind: 'person', id }),
      },
    });
  }

  return {
    setLang(next: Lang) {
      lang = next;
      said = '';
    },
    restart() {
      hint.classList.remove('gone');
      world = fresh();
      before = new Map();
      marker = null;
    },
    dispose() {
      disposed = true;
      setRunning();
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', resize);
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
