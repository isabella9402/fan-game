import { content } from '../content/load';
import { currentEvent } from '../engine/step';
import type { SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { Choices } from './Choices';

export function Live({ save }: { save: SaveV1 }) {
  const now = currentEvent(save, content);
  if (!now) return null;
  const { event, step, index, picked } = now;
  return (
    <Screen
      name="live"
      follow={`${step.id} ${picked ?? ''}`}
      actions={<Choices save={save} choices={step.choices} picked={picked} />}
    >
      {/* Earlier lines stay, so a step that is only choices still has its story above it. */}
      {event.steps.slice(0, index + 1).map((s) => {
        const chosen = s.choices?.find((c) => c.id === save.choices[`${event.id}.${s.id}`]);
        return (
          <div key={s.id} className="story">
            {s.text && <p>{s.text.en}</p>}
            {chosen && <p className="mine">You: {chosen.text.en}</p>}
            {chosen?.reply && <p>{chosen.reply.en}</p>}
          </div>
        );
      })}
    </Screen>
  );
}
