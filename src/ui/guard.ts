// One shield against carried-over taps: when the screen changes under the thumb, a tap meant for
// the old screen must not land on a button that was not there a moment ago. Story screens ignore
// taps for a moment (double taps). Rush screens go further, because mashing is normal there: they
// arm only after the thumb has rested, so no run of taps can reach the next screen's buttons.
import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { currentChat, currentEvent } from '../engine/step';
import { content } from '../content/load';
import type { SaveV2 } from '../engine/types';

const GUARD_MS = 500; // longer than a double tap, shorter than reading anything
const QUIET_MS = 500; // no pointer down for this long arms a rush screen
const RESULT_MS = 800; // and a result stays put at least this long

export type ChatMode = 'arriving' | 'choices' | 'reply' | 'end';

export function chatMode(save: SaveV2): ChatMode | null {
  const now = currentChat(save, content);
  if (!now) return null;
  if (now.picked !== undefined) return 'reply';
  if (now.message.choices) return 'choices';
  return now.index + 1 < now.chat.messages.length ? 'arriving' : 'end';
}

/** What is under the thumb right now, and for how long a fresh one ignores taps. */
export function screenGuard(save: SaveV2): [key: string, ms: number, quiet: boolean] {
  const { week, phase, ref, step } = save.at;
  const base = `${week}.${phase}.${ref}`;
  const rush = save.rush;
  if (phase === 'milestone' && rush) {
    const needsLogin = rush.pressAt > 0 && !rush.loggedIn;
    const onMap = rush.stage === 'map' && rush.section !== null;
    const key = `${base}.${rush.stage}.${rush.notOpen}.${needsLogin}.${rush.onTab}.${onMap}`;
    const late = rush.stage === 'won' || rush.stage === 'lost' || rush.stage === 'jo-offer';
    return [key, late ? RESULT_MS : QUIET_MS, true];
  }
  // Chat bubbles arriving do not move any button, so they are one screen.
  if (phase === 'chat') {
    const mode = chatMode(save);
    return [`${base}.${mode}.${mode === 'arriving' ? '' : step}`, GUARD_MS, false];
  }
  const live = currentEvent(save, content);
  return [live ? `${base}.${step}.${live.picked}` : base, GUARD_MS, false];
}

let shownAt = 0;
/** How long the current screen has been up. */
export const screenAge = () => performance.now() - shownAt;

/**
 * `data-instant="ms"` marks what a quick thumb is meant to hit (예매하기, seats): it waits only that
 * long after the screen appears, however fast the taps come.
 */
export function useGuard(key: string, ms: number, quiet: boolean) {
  const since = useRef(0);
  const [guarding, setGuarding] = useState(false);
  // Layout effect: armed before the next tap can arrive.
  useLayoutEffect(() => {
    shownAt = performance.now();
    since.current = shownAt + ms;
    setGuarding(ms > 0);
    let id = 0;
    // Taps push `since` back, so look again until it has really passed.
    const wait = () => {
      const left = since.current - performance.now();
      if (left > 0) id = window.setTimeout(wait, left);
      else setGuarding(false);
    };
    wait();
    return () => clearTimeout(id);
  }, [key, ms, quiet]);
  return {
    'data-guard': guarding ? '' : undefined,
    onPointerDownCapture: () => {
      const now = performance.now();
      if (quiet && now < since.current) since.current = Math.max(since.current, now + QUIET_MS);
    },
    onClickCapture: (e: MouseEvent) => {
      const instant = (e.target as Element).closest<HTMLElement>('[data-instant]');
      const until = instant ? shownAt + Number(instant.dataset.instant) : since.current;
      if (performance.now() < until) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
}
