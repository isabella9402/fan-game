import { useEffect } from 'react';
import { content } from '../content/load';
import { currentChat } from '../engine/step';
import type { SaveV1 } from '../engine/types';
import { gameStore } from '../store';
import { chatMode } from '../ui/guard';
import { SIDEWAYS } from '../ui/rotate';
import { Screen } from '../ui/Screen';
import { Choices } from './Choices';

const NAMES: Record<string, string> = { jo: 'Jo', leti: 'Leti', tess: 'Tess' };
const BUBBLE_MS = 700; // about the pace of a lively group chat

function Bubble({ from, text }: { from: string; text: string }) {
  const mine = from === 'you';
  return (
    <div className={mine ? 'bubble mine' : 'bubble'}>
      {!mine && <small>{NAMES[from] ?? from}</small>}
      <p>{text}</p>
    </div>
  );
}

const next = () => gameStore().getState().dispatch({ type: 'continue' });

/** The rest of the burst at once: stops at a choice or the last message. */
function showAll() {
  while (chatMode(gameStore().getState().save) === 'arriving') {
    const before = gameStore().getState().save;
    next();
    if (gameStore().getState().save === before) return;
  }
}

/** Sends the next bubble on its own while the player can actually see the chat. */
function useArrival(arriving: boolean, key: string, paused: boolean) {
  useEffect(() => {
    if (!arriving || paused) return;
    const sideways = window.matchMedia(SIDEWAYS);
    let id: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(id);
      if (!document.hidden && !sideways.matches) id = setTimeout(next, BUBBLE_MS);
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    sideways.addEventListener('change', arm);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', arm);
      sideways.removeEventListener('change', arm);
    };
  }, [arriving, key, paused]);
}

export function Chat({ save, paused }: { save: SaveV1; paused: boolean }) {
  const now = currentChat(save, content);
  const arriving = chatMode(save) === 'arriving';
  useArrival(arriving, `${save.at.ref}.${save.at.step}`, paused);
  if (!now) return null;
  const { chat, message, index, picked } = now;
  return (
    <Screen
      name="chat"
      follow={`${index} ${picked ?? ''}`}
      actions={
        arriving ? (
          <button onClick={showAll}>Show all messages</button>
        ) : (
          <Choices save={save} choices={message.choices} picked={picked} />
        )
      }
    >
      <h2>{chat.room === 'group' ? 'Group chat' : 'Jo (private)'}</h2>
      {/* Tapping anywhere in the thread, empty space too, does the same as the button. */}
      <div className="thread" onClick={arriving ? showAll : undefined}>
        {chat.messages.slice(0, index + 1).map((m, i) => {
          const chosen = m.choices?.find((c) => c.id === save.choices[`${chat.id}.${i}`]);
          return (
            <div key={i} className="turn">
              {m.text && <Bubble from={m.from ?? 'jo'} text={m.text.en} />}
              {chosen && <Bubble from="you" text={chosen.text.en} />}
              {/* Replies carry no sender in the content; they are written in Jo's voice. */}
              {chosen?.reply && <Bubble from="jo" text={chosen.reply.en} />}
            </div>
          );
        })}
      </div>
    </Screen>
  );
}
