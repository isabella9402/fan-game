import { canAfford } from '../engine/step';
import type { Choice, SaveV1 } from '../engine/types';
import { useGame } from '../store';

const EFFECT_NAME = { energy: 'energy', money: 'coins', 'bond.c': 'Jo bond' } as const;

/** Choice buttons while unanswered, Continue otherwise. */
export function Choices({ save, choices, picked }: { save: SaveV1; choices?: Choice[]; picked?: string }) {
  const dispatch = useGame((s) => s.dispatch);
  if (!choices || picked !== undefined)
    return (
      <button className="primary" onClick={() => dispatch({ type: 'continue' })}>
        Continue
      </button>
    );
  return (
    <>
      {choices.map((c) => (
        <button key={c.id} className="choice" disabled={!canAfford(save, c)} onClick={() => dispatch({ type: 'choose', choice: c.id })}>
          <span>{c.text.en}</span>
          {c.effect && (
            <small>
              {Object.entries(c.effect)
                .map(([key, n]) => `${n > 0 ? '+' : ''}${n} ${EFFECT_NAME[key as keyof typeof EFFECT_NAME]}`)
                .join(', ')}
              {!canAfford(save, c) && ' (not enough coins)'}
            </small>
          )}
        </button>
      ))}
    </>
  );
}
