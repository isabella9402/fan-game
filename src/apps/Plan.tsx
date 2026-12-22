import * as B from '../engine/balance';
import { confirmReason, lockReason, preview } from '../engine/step';
import { startRush, tripCost } from '../engine/ticket';
import { ACTION_IDS, type ActionId, type ConfirmReason, type LockReason, type SaveV2 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { useGame } from '../store';

export const ACTIONS: Record<ActionId, { name: string; gain: string }> = {
  browse: { name: 'Browse', gain: 'Sometimes posts or a story' },
  msg: { name: 'Message Jo', gain: 'A private chat with Jo' },
  content: { name: 'Watch clips', gain: 'Your group cheers you up' },
  rest: { name: 'Rest', gain: 'Sleep early' },
  work: { name: 'Work a shift', gain: 'Earn coins' },
  practice: { name: 'Practice tickets', gain: 'Faster ticket hands. Once only' },
};

const LOCKED: Record<LockReason, string> = {
  'not-planning': 'Not now',
  'already-practiced': 'Once per game',
  'week-full': 'Week is full',
  'once-a-week': 'Once a week',
  'too-tired': 'Too tired: rest first',
};

const REFUSED: Record<Exclude<ConfirmReason, 'week-not-full'>, string> = {
  'not-planning': 'Not now',
  'plan-too-tiring': 'Too tired for that shift',
};

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Only what would really change, so a full energy bar does not promise +4. */
function delta(save: SaveV2, id: ActionId) {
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

/** The real price for this player: the engine decides whether Jo shares the room. */
function goal(save: SaveV2) {
  const { week } = save.at;
  if (save.ticket === 'won') return 'You have your ticket.';
  const { close } = startRush('first', false, save.bond.c ?? 0);
  const need = `You need ${tripCost('normal', close)} coins; you have ${save.money}.`;
  if (week > B.SALE_WEEK) return `Returned tickets this week. ${need}`;
  return `Tickets open ${week === B.SALE_WEEK ? 'this week' : `in week ${B.SALE_WEEK}`}. ${need}`;
}

/** What practicing is still good for, in the engine's numbers. */
function practiceGain(week: number) {
  const night = `night refresh ${B.NIGHT_COOLDOWN_S.practiced} s`;
  if (week > B.SALE_WEEK) return `Faster ${night}. Once only`;
  return `Booking forgives ${B.GRACE_S.practiced} s, easier code, ${night}`;
}

export function Plan({ save }: { save: SaveV2 }) {
  const dispatch = useGame((s) => s.dispatch);
  const after = preview(save);
  const refused = confirmReason(save);
  return (
    <Screen
      name="plan"
      actions={
        <button className="primary" disabled={refused !== null} onClick={() => dispatch({ type: 'confirmPlan' })}>
          {refused === null
            ? 'Live this week'
            : refused === 'week-not-full'
              ? `Pick ${B.SLOTS - save.plan.length} more`
              : REFUSED[refused]}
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
        {refused === 'plan-too-tiring'
          ? 'Slots run in order: remove the shift, rest, add it again.'
          : `After: energy ${after.energy}, coins ${after.money}, Jo ${after.bond}`}
      </p>
      <div className="cards thumb-zone">
        {ACTION_IDS.map((id) => {
          const why = lockReason(save, id);
          const gain = id === 'practice' ? practiceGain(save.at.week) : ACTIONS[id].gain;
          return (
            <button key={id} className="action" disabled={why !== null} data-action={id} onClick={() => dispatch({ type: 'plan', id })}>
              <b>{ACTIONS[id].name}</b>
              {why !== 'already-practiced' && <span className="delta">{delta(save, id)}</span>}
              <small>{why === null ? gain : LOCKED[why]}</small>
            </button>
          );
        })}
      </div>
    </Screen>
  );
}
