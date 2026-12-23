// Draws one frame: the ground, the tap marker, people (and, before the art, props) from back to
// front by the row of their feet, then what always covers them. Reads the world, changes nothing.
import { SPRITE, SPRITES, TILE, type AreaData, type SpriteId } from '../world/types';
import { loadImage } from './assets';
import type { Screen } from './camera';

export interface Art {
  ground: HTMLImageElement | null;
  over: HTMLImageElement | null;
  people: HTMLImageElement | null;
  /** Pictures still on their way. */
  pending: number;
}

/** The sheet holds three facings of three steps for every sprite. */
const SHEET_COLUMNS = 9;

/**
 * Flat shapes at once; each picture takes their place in `art` when it arrives. A picture of
 * another size was drawn for another map or cast: the flat shapes stay until the art catches up.
 */
export function loadArt(area: AreaData): Art {
  const art: Art = { ground: null, over: null, people: null, pending: 3 };
  const map = [area.rows[0]!.length * TILE, area.rows.length * TILE] as const;
  const load = (key: 'ground' | 'over' | 'people', path: string, [w, h]: readonly [number, number]) =>
    void loadImage(path).then((image) => {
      art.pending--;
      if (image && image.width === w && image.height === h) art[key] = image;
    });
  load('ground', `area/${area.id}.png`, map);
  load('over', `area/${area.id}.over.png`, map);
  load('people', 'chars/street.png', [SHEET_COLUMNS * SPRITE.w, SPRITES.length * SPRITE.h]);
  return art;
}

export interface Actor {
  sprite: SpriteId;
  /** Soles, in art pixels. */
  x: number;
  y: number;
  column: number;
  mirrored: boolean;
}

/** A picture laid on the map besides the area's own (the new things in the room). */
export interface Extra {
  image: HTMLImageElement;
  frame: readonly number[];
  at: readonly number[];
  /** Drawn after the covering layer. */
  above: boolean;
}

export interface Scene {
  area: AreaData;
  actors: Actor[];
  camera: [number, number];
  /** Where the player is heading, in art pixels. */
  marker: [number, number] | null;
  extras?: Extra[];
}

const TILE_COLORS: Record<string, string> = {
  pavement: '#d9ccc9',
  crossing: '#efe7ea',
  grass: '#9fcf9a',
  park_path: '#e8d5b5',
  road: '#6f6684',
  roof: '#8f9fd6',
  building_lot: '#c9a9bd',
  hedge: '#5f9a78',
};
const PROP_COLORS: Record<string, string> = {
  front_albums: '#8fb6c9',
  front_cafe: '#f6c9b8',
  tree: '#4f8a68',
  bush: '#6fb38a',
  bus_shelter: '#8fb6c9',
  big_screen: '#4b4470',
  bench: '#a9745a',
};
const BOX_COLORS = ['#8d6bd1', '#e0607a', '#2f9e93', '#d98a3a', '#4a78c4', '#c25693', '#5c9c4e', '#a35f4a', '#6b6fb8', '#b08a2e'];
const OUTLINE = '#4a2e48';

export function draw(ctx: CanvasRenderingContext2D, screen: Screen, art: Art, scene: Scene) {
  const { zoom, width, height } = screen;
  const [camX, camY] = scene.camera;
  const { area } = scene;
  const size = (v: number) => v * zoom;
  const toX = (x: number) => Math.round(x * zoom) - camX;
  const toY = (y: number) => Math.round(y * zoom) - camY;
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(toX(x), toY(y), size(w), size(h));
  };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  // A room is smaller than the screen: its surround fills the rest. Outdoors, a colour no tile
  // has, so that a look past the map shows.
  ctx.fillStyle = area.surround ?? '#2b2743';
  ctx.fillRect(0, 0, width, height);

  // Only the part of a picture that is on screen, on whole art pixels.
  const layer = (image: HTMLImageElement) => {
    const sx = Math.max(0, Math.floor(camX / zoom));
    const sy = Math.max(0, Math.floor(camY / zoom));
    const sw = Math.min(image.width - sx, Math.ceil(width / zoom) + 1);
    const sh = Math.min(image.height - sy, Math.ceil(height / zoom) + 1);
    if (sw > 0 && sh > 0) ctx.drawImage(image, sx, sy, sw, sh, size(sx) - camX, size(sy) - camY, size(sw), size(sh));
  };

  if (art.ground) layer(art.ground);
  else {
    // Only the tiles on screen: the map is many screens large.
    const span = TILE * zoom;
    const cols = area.rows[0]!.length;
    for (let ty = Math.max(0, Math.floor(camY / span)); ty < Math.min(area.rows.length, Math.ceil((camY + height) / span)); ty++)
      for (let tx = Math.max(0, Math.floor(camX / span)); tx < Math.min(cols, Math.ceil((camX + width) / span)); tx++)
        box(tx * TILE, ty * TILE, TILE, TILE, TILE_COLORS[area.legend[area.rows[ty]![tx]!]!] ?? '#888');
  }

  // Below the map, where the buttons are, its last row of tiles goes on.
  const rows = area.rows.length;
  for (let ty = rows; !area.surround && toY(ty * TILE) < height; ty++) {
    if (art.ground) {
      const sx = Math.max(0, Math.floor(camX / zoom));
      const sw = Math.min(art.ground.width - sx, Math.ceil(width / zoom) + 1);
      ctx.drawImage(art.ground, sx, (rows - 1) * TILE, sw, TILE, size(sx) - camX, toY(ty * TILE), size(sw), size(TILE));
    } else
      for (let tx = 0; tx < area.rows[0]!.length; tx++)
        box(tx * TILE, ty * TILE, TILE, TILE, TILE_COLORS[area.legend[area.rows[rows - 1]![tx]!]!] ?? '#888');
  }

  if (scene.marker) {
    const [mx, my] = scene.marker;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = size(3);
    ctx.beginPath();
    ctx.ellipse(toX(mx), toY(my), size(11), size(6), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = size(1.5);
    ctx.stroke();
  }

  const extra = (above: boolean) => {
    for (const { image, frame: [fx = 0, fy = 0, w = 0, h = 0], at: [ax = 0, ay = 0], above: over } of scene.extras ?? [])
      if (over === above) ctx.drawImage(image, fx, fy, w, h, toX(ax), toY(ay), size(w), size(h));
  };
  extra(false);

  const things: [feetY: number, paint: () => void][] = [];
  if (!art.ground)
    for (const prop of area.props) {
      const [w, h] = prop.solid ?? [1, 1];
      // Fronts are tall boxes; decoration without a footprint is left out of the grey version.
      if (!prop.solid) continue;
      if (toX((prop.at[0] + w) * TILE) < 0 || toX(prop.at[0] * TILE) > width) continue;
      if (toY((prop.at[1] + h) * TILE) < 0 || toY(prop.at[1] * TILE) > height) continue;
      const bottom = (prop.at[1] + h) * TILE;
      things.push([
        bottom - 1,
        () => {
          box(prop.at[0] * TILE, bottom - h * TILE, w * TILE, h * TILE, OUTLINE);
          box(prop.at[0] * TILE + 1, bottom - h * TILE + 1, w * TILE - 2, h * TILE - 2, PROP_COLORS[prop.art] ?? '#b7a4c9');
        },
      ]);
    }

  for (const actor of scene.actors) {
    const left = actor.x - SPRITE.axis;
    const top = actor.y - SPRITE.feet;
    if (toX(left + SPRITE.w) < 0 || toX(left) > width || toY(top + SPRITE.h) < 0 || toY(top) > height) continue;
    things.push([
      actor.y,
      () => {
        ctx.fillStyle = 'rgba(40, 25, 55, 0.22)';
        ctx.beginPath();
        ctx.ellipse(toX(actor.x), toY(actor.y), size(8), size(2.5), 0, 0, Math.PI * 2);
        ctx.fill();
        const row = SPRITES.indexOf(actor.sprite);
        if (art.people) {
          const x = toX(left);
          const y = toY(top);
          ctx.save();
          if (actor.mirrored) {
            ctx.translate(x + size(SPRITE.w), y);
            ctx.scale(-1, 1);
          } else ctx.translate(x, y);
          ctx.drawImage(art.people, actor.column * SPRITE.w, row * SPRITE.h, SPRITE.w, SPRITE.h, 0, 0, size(SPRITE.w), size(SPRITE.h));
          ctx.restore();
          return;
        }
        // The grey version: a 26 x 40 box whose eyes show the way it faces.
        box(left + 4, top + 6, 18, 31, OUTLINE);
        box(left + 5, top + 7, 16, 29, BOX_COLORS[row] ?? '#999');
        box(left + 7, top + 9, 12, 11, '#ffe0c7');
        const facing = Math.floor(actor.column / 3); // 0 down, 1 side, 2 up
        if (facing === 0) {
          box(left + 9, top + 14, 2, 2, OUTLINE);
          box(left + 15, top + 14, 2, 2, OUTLINE);
        } else if (facing === 1) box(left + (actor.mirrored ? 8 : 16), top + 14, 2, 2, OUTLINE);
      },
    ]);
  }
  things.sort((a, b) => a[0] - b[0]);
  for (const [, paint] of things) paint();

  if (art.over) layer(art.over);
  extra(true);
}
