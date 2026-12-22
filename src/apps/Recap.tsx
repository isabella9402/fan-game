import { content } from '../content/load';
import * as B from '../engine/balance';
import { unreadPosts } from '../engine/step';
import type { SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { usePrefs } from '../ui/prefs';
import { useGame } from '../store';
import { Posts } from './News';

export function Recap({ save }: { save: SaveV1 }) {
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
