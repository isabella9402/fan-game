import { content } from '../content/load';
import { currentChat } from '../engine/step';
import type { SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { Choices } from './Choices';

const NAMES: Record<string, string> = { jo: 'Jo', leti: 'Leti', tess: 'Tess' };

function Bubble({ from, text }: { from: string; text: string }) {
  const mine = from === 'you';
  return (
    <div className={mine ? 'bubble mine' : 'bubble'}>
      {!mine && <small>{NAMES[from] ?? from}</small>}
      <p>{text}</p>
    </div>
  );
}

export function Chat({ save }: { save: SaveV1 }) {
  const now = currentChat(save, content);
  if (!now) return null;
  const { chat, message, index, picked } = now;
  return (
    <Screen
      name="chat"
      follow={`${index} ${picked ?? ''}`}
      actions={<Choices save={save} choices={message.choices} picked={picked} />}
    >
      <h2>{chat.room === 'group' ? 'Group chat' : 'Jo (private)'}</h2>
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
    </Screen>
  );
}
