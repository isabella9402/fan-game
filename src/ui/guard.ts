// One shield against carried-over taps: when the screen changes under the thumb, the second half
// of a double tap must not land on a button that was not there a moment ago.
import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { currentChat, currentEvent } from '../engine/step';
import { content } from '../content/load';
import type { SaveV2 } from '../engine/types';

const GUARD_MS = 500; // longer than a double tap, shorter than reading anything
const RUSH_MS = 400; // the rush runs on a clock: just past a double tap
const RESULT_MS = 800; // a result can appear while the player is still hammering keys

export type ChatMode = 'arriving' | 'choices' | 'reply' | 'end';

export function chatMode(save: SaveV2): ChatMode | null {
  const now = currentChat(save, content);
  if (!now) return null;
  if (now.picked !== undefined) return 'reply';
  if (now.message.choices) return 'choices';
  return now.index + 1 < now.chat.messages.length ? 'arriving' : 'end';
}

/** What is under the thumb right now, and for how long a fresh one ignores taps. */
export function screenGuard(save: SaveV2): [key: string, ms: number] {
  const { week, phase, ref, step } = save.at;
  const base = `${week}.${phase}.${ref}`;
  const rush = save.rush;
  if (phase === 'milestone' && rush) {
    const needsLogin = rush.pressAt > 0 && !rush.loggedIn;
    const onMap = rush.stage === 'map' && rush.section !== null;
    const key = `${base}.${rush.stage}.${rush.notOpen}.${needsLogin}.${rush.onTab}.${onMap}`;
    const late = rush.stage === 'won' || rush.stage === 'lost' || rush.stage === 'jo-offer';
    return [key, late ? RESULT_MS : RUSH_MS];
  }
  // Chat bubbles arriving do not move any button, so they are one screen.
  if (phase === 'chat') {
    const mode = chatMode(save);
    return [`${base}.${mode}.${mode === 'arriving' ? '' : step}`, GUARD_MS];
  }
  const live = currentEvent(save, content);
  return [live ? `${base}.${step}.${live.picked}` : base, GUARD_MS];
}

export function useGuard(key: string, ms: number) {
  const since = useRef(0);
  const [guarding, setGuarding] = useState(false);
  // Layout effect: armed before the next tap can arrive.
  useLayoutEffect(() => {
    since.current = ms ? performance.now() + ms : 0;
    setGuarding(ms > 0);
    const id = setTimeout(() => setGuarding(false), ms);
    return () => clearTimeout(id);
  }, [key, ms]);
  return {
    'data-guard': guarding ? '' : undefined,
    onClickCapture: (e: MouseEvent) => {
      if (performance.now() < since.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
}
