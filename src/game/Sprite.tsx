// Pictures cut out of the stage atlases (assets/s3/index.json), sized from their own frames, so
// that a redrawn atlas of another size drops in.
import type { CSSProperties, ReactNode } from 'react';
import atlas from '../assets/s3/index.json';
import { assetUrl } from '../render/assets';
import type { CardId } from '../engine/content';

export type Sheet = keyof typeof atlas;

export const frameOf = (sheet: Sheet, name: string): number[] =>
  (atlas[sheet].frames as unknown as Record<string, number[]>)[name]!;

/**
 * CSS px per art px for a picture `art` wide shown about `width` CSS px wide: a whole number of
 * device pixels when that comes close, so the pixels stay even.
 */
export function scaleFor(art: number, width: number): number {
  const dpr = window.devicePixelRatio || 1;
  const whole = Math.floor((width * dpr) / art + 0.001);
  return whole >= 1 && (whole * art) / dpr >= width * 0.8 ? whole / dpr : width / art;
}

interface SpriteProps {
  sheet: Sheet;
  name: string;
  /** CSS px per art px. */
  scale: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function Sprite({ sheet, name, scale, label, className, style, children }: SpriteProps) {
  const [x = 0, y = 0, w = 0, h = 0] = frameOf(sheet, name);
  return (
    <span
      className={`sprite ${className ?? ''}`}
      style={{ width: w * scale, height: h * scale, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      data-art={`${sheet}:${name}`}
    >
      {/* The atlas is cut here; covers and cards laid over it are not. */}
      <span className="cut">
        <img src={assetUrl(`s3/${atlas[sheet].file}`)} alt="" draggable={false} style={{ transform: `scale(${scale}) translate(${-x}px, ${-y}px)` }} />
      </span>
      {children}
    </span>
  );
}

/**
 * Every card in the game is drawn here, at a whole number of device pixels per art pixel, so the
 * size on screen is only about the `width` asked for; the height follows the picture. Where even one
 * to one is far too wide, every other pixel is shown. `sleeve` and `toploader` lay the covers over
 * it. `pixels` fixes that number and the atlas, for a card laid into another picture.
 */
export function Card({ id, width, pixels, large, sleeve, toploader, label }: { id: CardId | 'back' | 'empty'; width?: number; pixels?: number; large?: boolean; sleeve?: boolean; toploader?: boolean; label?: string }) {
  const dpr = window.devicePixelRatio || 1;
  // The small atlas up to three times its size, so that nothing is shrunk more than it must be.
  const sheet = !large && (pixels !== undefined || width! * dpr <= frameOf('cards.small', id)[2]! * 3) ? 'cards.small' : 'cards.large';
  const art = frameOf(sheet, id)[2]!;
  const times = (width! * dpr) / art;
  // Rounded down, unless the next size is nearly there.
  const whole = times >= 0.7 ? Math.max(1, Math.floor(times + 0.3)) : 0.5;
  const scale = (pixels ?? whole) / dpr;
  const covers = sheet === 'cards.small' ? 'covers.small' : 'covers.large';
  const offsets = atlas[covers].offset as Record<string, number[]>;
  // Covers are drawn around a card of this many art px.
  const around = frameOf(covers, 'sleeve')[2]! + 2 * offsets.sleeve![0]!;
  const coverScale = (art * scale) / around;
  return (
    <Sprite sheet={sheet} name={id} scale={scale} label={label} className="card">
      {(['sleeve', 'toploader'] as const).map((name) =>
        (name === 'sleeve' ? sleeve : toploader) ? (
          <Sprite
            key={name}
            sheet={covers}
            name={name}
            scale={coverScale}
            className="cover"
            style={{ left: offsets[name]![0]! * coverScale, top: offsets[name]![1]! * coverScale }}
          />
        ) : null,
      )}
    </Sprite>
  );
}

export const Icon = ({ name, scale = 2 }: { name: string; scale?: number }) => <Sprite sheet="icons" name={name} scale={scale} />;

/** Whole device pixels per art pixel for a picture that has cards laid into it: never under one. */
export const wholeFor = (art: number, width: number) => Math.max(1, Math.floor((width * (window.devicePixelRatio || 1)) / art + 0.001));
