// The game's side of the world view: which world to show, what an arrival does, what gets saved
// while walking, and where the pointers and signs over the map go. Rules stay in the engine.
import roomAtlas from '../assets/s3/room.json';
import { loadImage } from '../render/assets';
import { VIEW_ART_PX, zoomFor } from '../render/camera';
import { loadArt, type Art, type Extra } from '../render/renderer';
import { arrival, worldKey, worldOf } from '../engine/stage-view';
import { stageStore } from '../stage-store';
import { STAGE3 as game } from '../content/stage';
import { BUBBLES, createWorld, feet, free, TILE, type Tap, type World } from '../world';
import { createView, type ViewParts } from '../walk/view';
import { loadZooms, saveZooms } from './prefs';

/** While she walks, her place is saved this often. */
const SAVE_EVERY_MS = 2000;
/** Half of the fade through a door. */
export const FADE_MS = 180;
/** How many whole zoom steps a room may start closer than the street to fill the width. */
const ROOM_STEPS = 3;

export interface SceneParts extends ViewParts {
  top: HTMLElement;
  bottom: HTMLElement;
  /** Holds the `data-anchor` elements laid over the map. */
  overlay: HTMLElement;
  fade: HTMLElement;
}

export function startScene(parts: SceneParts, options: { paused: () => boolean; test: boolean }) {
  const store = stageStore();
  const seed = options.test ? 7 : Date.now() >>> 0;
  const arts = new Map<string, Art>();
  const zooms = loadZooms();
  let world!: World;
  let key = '';
  let leaving = false;
  let walking = false;
  let savedAt = 0;
  let room: HTMLImageElement | null = null;
  let timers: ReturnType<typeof setTimeout>[] = [];

  function build() {
    const { save } = store.getState();
    const next = worldKey(save, game);
    const moved = !!world && (world.area.id !== save.at.area || (!walking && (world.player.tile[0] !== save.at.x || world.player.tile[1] !== save.at.y)));
    if (next === key && !moved) return false;
    key = next;
    const { area, cast } = worldOf(save, game);
    world = createWorld(area, cast, BUBBLES, seed);
    walking = false;
    return true;
  }
  build();

  const artOf = () => {
    let art = arts.get(world.area.id);
    if (!art) arts.set(world.area.id, (art = loadArt(world.area)));
    return art;
  };

  /** A room's zoom fills the width, a few whole steps closer than the street at most. */
  function view(across: number): number {
    const indoors = !!world.area.surround;
    const kept = indoors ? zooms.in : zooms.out;
    if (kept) return kept;
    if (!indoors) return VIEW_ART_PX;
    const street = zoomFor(across, VIEW_ART_PX);
    const fill = Math.floor(across / (world.area.rows[0]!.length * TILE));
    return across / Math.min(street + ROOM_STEPS, Math.max(street, fill));
  }

  /** Where she stands, into the save. Refused by the rules when nothing changed. */
  function place() {
    const { player } = world;
    const [x, y] = player.tile;
    savedAt = performance.now();
    store.getState().dispatch({ type: 'at', area: world.area.id, x, y, dir: player.dir });
  }

  function through(to: string) {
    leaving = true;
    parts.fade.classList.add('on');
    timers = [
      setTimeout(() => {
        store.getState().dispatch({ type: 'exit', to });
        leaving = false;
        parts.fade.classList.remove('on');
      }, FADE_MS),
    ];
  }

  function extras(): Extra[] | undefined {
    const result = store.getState().save.challenge?.result;
    const bias = store.getState().save.bias;
    if (!room || !result || world.area.id !== 'home.room') return;
    const names = result === 'won' ? ['albums', `frame.${bias}`, 'sticker', 'note'] : ['albums', 'sticker.binder', 'note'];
    const atlas = roomAtlas as unknown as Record<string, { frame: number[]; at: number[]; aboveOver: boolean }>;
    return names.flatMap((name) => (atlas[name] ? [{ image: room!, frame: atlas[name].frame, at: atlas[name].at, above: atlas[name].aboveOver }] : []));
  }

  /** A person or a thing in art pixels: where a mark over it stands. */
  function headOf(anchor: string, drawn: ReadonlyMap<string, [number, number]>): [number, number] | null {
    const [kind, id = ''] = anchor.split('=');
    if (kind === 'tile') {
      const [x = 0, y = 0] = id.split(',').map(Number);
      return [x * TILE + TILE / 2, y * TILE];
    }
    const person = drawn.get(id);
    // A sign stands beside its owner, on the side nearer the wall.
    if (person && kind === 'sign') return [person[0] + (person[0] < (world.area.rows[0]!.length * TILE) / 2 ? -10 : 10), person[1] - 18];
    if (person) return [person[0], person[1] - 34];
    const prop = world.area.props.find((p) => p.id === id);
    if (prop) return [(prop.at[0] + (prop.solid?.[0] ?? 1) / 2) * TILE, prop.at[1] * TILE - 4];
    return null;
  }

  function placed(drawn: ReadonlyMap<string, [number, number]>) {
    const width = parts.frame.clientWidth;
    for (const el of parts.overlay.querySelectorAll<HTMLElement>('[data-anchor]')) {
      const art = headOf(el.dataset.anchor!, drawn);
      if (!art) {
        el.style.visibility = 'hidden';
        continue;
      }
      let [x, y] = scene.toFrame(...art);
      if (el.dataset.anchor!.startsWith('sign=')) {
        const person = drawn.get(el.dataset.anchor!.slice(5));
        el.dataset.side = person && person[0] < (world.area.rows[0]!.length * TILE) / 2 ? 'left' : 'right';
      }
      if (el.dataset.edge) {
        // The arrow stays on the screen and turns towards what is off it.
        const top = parts.top.offsetTop + parts.top.offsetHeight + 56;
        const bottom = parts.bottom.offsetTop - 8;
        const cx = Math.min(width - 32, Math.max(32, x));
        const cy = Math.min(bottom, Math.max(top, y));
        const off = Math.abs(cx - x) > 1 || Math.abs(cy - y) > 1;
        el.style.setProperty('--turn', off ? `${Math.atan2(y - cy, x - cx) - Math.PI / 2}rad` : '0rad');
        [x, y] = [cx, cy];
      }
      el.style.visibility = 'visible';
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  const scene = createView(parts, {
    world: () => world,
    art: artOf,
    paused: () => leaving || options.paused(),
    view,
    keep(next) {
      if (world.area.surround) zooms.in = next;
      else zooms.out = next;
      saveZooms(zooms);
    },
    insets: (h) => ({ top: parts.top.offsetTop + parts.top.offsetHeight, bottom: h - parts.bottom.offsetTop }),
    watch: [parts.top, parts.bottom],
    event(event) {
      // Saved first: what the arrival starts happens where she now stands.
      place();
      walking = false;
      const action = arrival(store.getState().save, game, event);
      if (action?.type === 'exit') through(action.to);
      else if (action) store.getState().dispatch(action);
    },
    ticked(now) {
      const moving = !!world.player.next || world.player.path.length > 0;
      if (moving && now - savedAt > SAVE_EVERY_MS) {
        walking = true;
        place();
      } else if (walking && !moving) {
        walking = false;
        place();
      }
      walking = moving;
    },
    placed,
    extras,
    // The crowd has no lines in the story: a passer in a doorway must not take the door's tap.
    silent: (id) => id.startsWith('passer.'),
    nearby(): Tap | undefined {
      const [x, y] = world.player.tile;
      const near: [number, Tap][] = [
        ...world.people.map((w): [number, Tap] => [Math.hypot(w.tile[0] - x, w.tile[1] - y), { kind: 'person', id: w.id }]),
        ...world.area.props
          .filter((p) => world.things.includes(p.id))
          .map((p): [number, Tap] => {
            const [w, h] = p.solid ?? [1, 1];
            const dx = Math.max(p.at[0] - x, 0, x - (p.at[0] + w - 1));
            const dy = Math.max(p.at[1] - y, 0, y - (p.at[1] + h - 1));
            return [Math.hypot(dx, dy), { kind: 'prop', id: p.id }];
          }),
      ];
      return near.filter(([d]) => d < 2.5).sort((a, b) => a[0] - b[0])[0]?.[1];
    },
  });

  const unsubscribe = store.subscribe((state, was) => {
    if (state.save === was.save) return;
    const area = world.area.id;
    if (build()) {
      scene.reset();
      // Another size of map may want another zoom.
      if (area !== world.area.id) scene.layout();
    }
    scene.touched();
  });

  const hidden = () => {
    if (!leaving) place();
  };
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('pagehide', hidden);

  void loadImage('s3/room.png').then((image) => {
    room = image;
    scene.touched();
  });
  scene.start();

  if (options.test) {
    // For scripts/clear_stage.mjs: where on the page to tap. It gives no orders.
    const client = (x: number, y: number) => {
      const rect = parts.frame.getBoundingClientRect();
      const [fx, fy] = scene.toFrame(x, y);
      return { x: rect.left + fx, y: rect.top + fy };
    };
    Object.assign(window, {
      __game: {
        state: () => ({
          area: world.area.id,
          tile: world.player.tile,
          moving: !!world.player.next || world.player.path.length > 0,
          zoom: scene.screen()?.zoom,
          dpr: scene.screen()?.dpr,
          artPending: artOf().pending,
          art: { ground: !!artOf().ground, people: !!artOf().people },
          room: !!room,
          extras: extras()?.length ?? 0,
        }),
        personPoint: (id: string) => {
          const walker = world.people.find((w) => w.id === id);
          if (!walker) return null;
          const [x, y] = feet(walker);
          return client(x, y - 14);
        },
        /** Somewhere on the thing that a finger takes for it: the middle of its footprint. */
        thingPoint: (id: string) => {
          const prop = world.area.props.find((p) => p.id === id);
          if (!prop) return null;
          const [w, h] = prop.solid ?? [1, 1];
          return client((prop.at[0] + w / 2) * TILE, (prop.at[1] + h / 2) * TILE);
        },
        tilePoint: (x: number, y: number) => client(x * TILE + 8, y * TILE + 8),
        freeTile: (x: number, y: number) => free(world, x, y),
        exits: () => world.area.exits,
      },
    });
  }

  return {
    /** A tap on a trader's sign: walk up to them. */
    walkTo: (who: string) => void scene.order({ kind: 'person', id: who }),
    /** Marks over the map were added or removed. */
    touched: scene.touched,
    layout: scene.layout,
    dispose() {
      for (const t of timers) clearTimeout(t);
      unsubscribe();
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', hidden);
      scene.dispose();
    },
  };
}
