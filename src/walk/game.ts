// The walk test on the shared view (view.ts): its one street, the bubble and the test hook.
import { collisionGrid } from '../world/grid';
import { BUBBLES, CAST, createWorld, feet, free, STREET, TILE, type World } from '../world';
import { loadArt, type Art } from '../render/renderer';
import { fontPending } from './font';
import type { Lang } from './strings';
import { createView } from './view';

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
  const grid = collisionGrid(STREET);
  const lines = new Map(BUBBLES.map((line) => [line.id, line]));
  const seed = () => (options.test ? 7 : Date.now() >>> 0);
  const fresh = () => createWorld(STREET, CAST, BUBBLES, seed(), options.crowd);

  let world: World = fresh();
  let lang = options.lang;
  const art: Art = loadArt(STREET);
  /** Art pixels asked across; the player's zoom changes it. */
  let view = options.view;
  const walkTimes: number[] = [];
  let fpsShown = 0;
  let said = '';
  let bubbleSize: [number, number] = [0, 0];

  function placeBubble(drawn: ReadonlyMap<string, [number, number]>) {
    let now = world.bubble;
    const at = now && drawn.get(now.who);
    // A speaker who is off the screen is not heard: the bubble would read as someone else's.
    if (at) {
      const [bx, by] = scene.toFrame(at[0], at[1] - 14);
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
    const [x, head] = scene.toFrame(at[0], at[1] - 36);
    const [, soles] = scene.toFrame(at[0], at[1] + 4);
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

  const scene = createView(
    { stage, frame: box, canvas },
    {
      world: () => world,
      art: () => art,
      view: () => view,
      keep(next) {
        view = next;
        options.keep?.(next);
      },
      insets: (h) => {
        // A new size: the bubble is measured again.
        said = '';
        return { top: top.offsetTop + top.offsetHeight, bottom: h - bottom.offsetTop };
      },
      watch: [top, bottom],
      /** A new walk ends the conversation, and the hint has done its job. */
      walking() {
        world.bubble = null;
        hint.classList.add('gone');
      },
      keeping() {
        const was = world.bubble;
        const gone = hint.classList.contains('gone');
        return () => {
          world.bubble = was;
          hint.classList.toggle('gone', gone);
        };
      },
      placed: placeBubble,
      ticked: measure,
    },
  );
  const { order } = scene;
  scene.start();
  // A bubble sized before its font arrived is sized again.
  const resize = () => (said = '');
  document.fonts.addEventListener('loadingdone', resize);

  if (options.test) {
    const client = (x: number, y: number) => {
      const rect = box.getBoundingClientRect();
      const [fx, fy] = scene.toFrame(x, y);
      return { x: rect.left + fx, y: rect.top + fy };
    };
    const mapSize = [grid.width * TILE, grid.height * TILE] as const;
    Object.assign(window, {
      __walk: {
        state: () => {
          const screen = scene.screen();
          const camera = scene.camera();
          return {
            running: scene.running(),
            frames: scene.frames(),
            lang,
            zoom: screen?.zoom,
            levels: screen && scene.levels(),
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
          };
        },
        /** Average cost of drawing one frame, the pixels read back so the work is really done. */
        drawMs: (times: number) => {
          const ctx = canvas.getContext('2d')!;
          const from = performance.now();
          for (let i = 0; i < times; i++) {
            scene.render(1);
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
      scene.reset();
    },
    dispose() {
      document.fonts.removeEventListener('loadingdone', resize);
      scene.dispose();
    },
  };
}
