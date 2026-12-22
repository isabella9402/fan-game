import * as B from '../engine/balance';
import { canPlan, preview } from '../engine/step';
import { tripCost } from '../engine/ticket';
import { ACTION_IDS, type ActionId, type SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { useGame } from '../store';

export const ACTIONS: Record<ActionId, { name: string; gain: string; locked?: string }> = {
  browse: { name: 'Browse', gain: 'More posts, maybe a story' },
  msg: { name: 'Message Jo', gain: 'A private chat', locked: 'Once a week' },
  content: { name: 'Watch clips', gain: 'Your group cheers you up' },
  rest: { name: 'Rest', gain: 'Sleep early' },
  work: { name: 'Work a shift', gain: 'Earn coins', locked: 'Too tired: rest first' },
  practice: { name: 'Practice click', gain: 'Wider timing on ticket day' },
};

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Only what would really change, so a full energy bar does not promise +4. */
function delta(save: SaveV1, id: ActionId) {
  const before = preview(save);
  const after = preview(save, [...save.plan, id]);
  const parts = [
    after.energy !== before.energy && `${signed(after.energy - before.energy)} energy`,
    after.money !== before.money && `${signed(after.money - before.money)} coins`,
    after.bond !== before.bond && `${signed(after.bond - before.bond)} Jo bond`,
  ].filter(Boolean);
  if (parts.length) return parts.join(', ');
  return before.energy === B.ENERGY_MAX ? 'Energy already full' : 'No change';
}

function goal(save: SaveV1) {
  const { week } = save.at;
  if (week <= B.SALE_WEEK)
    return `Tickets open ${week === B.SALE_WEEK ? 'this week' : `in week ${B.SALE_WEEK}`}. Trip: about ${tripCost('normal', false)} coins.`;
  if (save.ticket === 'won') return 'You have your ticket.';
  return `Returned tickets this week. Trip: about ${tripCost('normal', false)} coins.`;
}

export function Plan({ save }: { save: SaveV1 }) {
  const dispatch = useGame((s) => s.dispatch);
  const after = preview(save);
  const full = save.plan.length === B.SLOTS;
  return (
    <Screen
      name="plan"
      actions={
        <button className="primary" disabled={!full} onClick={() => dispatch({ type: 'confirmPlan' })}>
          {full ? 'Live this week' : `Pick ${B.SLOTS - save.plan.length} more`}
        </button>
      }
    >
      <p className="goal">{goal(save)}</p>
      <div className="slots">
        {Array.from({ length: B.SLOTS }, (_, slot) => {
          const id = save.plan[slot];
          return (
            <button
              key={slot}
              className={id ? 'slot filled' : 'slot'}
              disabled={!id}
              aria-label={id ? `Remove ${ACTIONS[id].name}` : `Empty slot ${slot + 1}`}
              onClick={() => dispatch({ type: 'unplan', slot })}
            >
              {id ? `${ACTIONS[id].name} ✕` : `Slot ${slot + 1}`}
            </button>
          );
        })}
      </div>
      <p className="muted after">
        After: energy {after.energy}, coins {after.money}, Jo {after.bond}
      </p>
      <div className="cards thumb-zone">
        {ACTION_IDS.map((id) => {
          const open = canPlan(save, id);
          // The engine says whether; each card has only one reason besides a full week.
          const why = full ? 'Week is full' : ACTIONS[id].locked;
          return (
            <button key={id} className="action" disabled={!open} data-action={id} onClick={() => dispatch({ type: 'plan', id })}>
              <b>{ACTIONS[id].name}</b>
              <span className="delta">{delta(save, id)}</span>
              <small>{open ? ACTIONS[id].gain : why}</small>
            </button>
          );
        })}
      </div>
    </Screen>
  );
}
