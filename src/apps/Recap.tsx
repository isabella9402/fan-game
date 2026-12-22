import { content } from '../content/load';
import * as B from '../engine/balance';
import { nothingToBuy, unreadPosts } from '../engine/step';
import { startRush, tripCost } from '../engine/ticket';
import type { SaveV2 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { usePrefs } from '../ui/prefs';
import { useGame } from '../store';
import { Posts } from './News';

export function Recap({ save }: { save: SaveV2 }) {
  const dispatch = useGame((s) => s.dispatch);
  const seconds = usePrefs((p) => p.runs.at(-1)?.weeks[save.at.week] ?? 0);
  const posts = unreadPosts(save, content);
  const last = save.at.week >= B.WEEKS;
  const rows = [
    ['Energy', save.flags['week.energy'] ?? save.energy, save.energy],
    ['Coins', save.flags['week.money'] ?? save.money, save.money],
    ['Jo bond', save.flags['week.bond'] ?? 0, save.bond.c ?? 0],
  ] as const;
  return (
    <Screen
      name="recap"
      actions={
        <button className="primary" onClick={() => dispatch({ type: 'continue' })}>
          {last ? 'Finish' : 'Next week'}
        </button>
      }
    >
      <h2>Week {save.at.week} done</h2>
      <table className="card">
        <tbody>
          {rows.map(([label, from, to]) => (
            <tr key={label}>
              <th>{label}</th>
              <td>
                {from} → <b>{to}</b>
              </td>
              <td>{to === from ? '–' : `${to > from ? '+' : ''}${to - from}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {save.plan.includes('practice') && (
        <p className="card">
          {save.at.week <= B.SALE_WEEK
            ? `Practice paid off. On ticket day a booking press is forgiven ${B.GRACE_S.practiced} s (was ${B.GRACE_S.normal} s), and seats sell slower while you type the code (only ${B.PRACTICE_CAPTCHA_SHARE * 100}% of that time counts). `
            : 'Practice paid off. '}
          In the night round you can refresh every {B.NIGHT_COOLDOWN_S.practiced} s (was {B.NIGHT_COOLDOWN_S.normal} s).
        </p>
      )}
      {nothingToBuy(save) && (
        <p className="card">
          Returned tickets: none for you this time. A trip costs {tripCost('normal', startRush('returns', false, save.bond.c ?? 0).close)}{' '}
          coins and you have {save.money}. Tess already has her seat.
        </p>
      )}
      {!last && (
        <p className="muted">
          Next week: +{B.ALLOWANCE} coins allowance, up to +{B.ENERGY_WEEKLY} energy.
        </p>
      )}
      <p className="muted">Time this week: {Math.round(seconds)} s</p>
      {posts.length > 0 && (
        <>
          <h2>New on your timeline</h2>
          <Posts posts={posts} />
        </>
      )}
    </Screen>
  );
}
