import { pathOf } from '../engine/step';
import type { SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';

export function End({ save, onNew, onStats }: { save: SaveV1; onNew: () => void; onStats: () => void }) {
  const concert = pathOf(save) === 'concert';
  return (
    <Screen
      name={concert ? 'end-concert' : 'end-home'}
      actions={
        <button className="primary" onClick={onStats}>
          Prototype stats
        </button>
      }
    >
      {concert ? (
        <>
          <h2>You were there</h2>
          <p>One ticket stub, no voice left, and a night you will retell for years.</p>
        </>
      ) : (
        <>
          <h2>Your night at home</h2>
          <p>No seat this year. You still had your light on, and Jo still called.</p>
          <p>The jar by the window says NEXT YEAR.</p>
          <p>Your {save.money} coins are a start.</p>
          {save.flags['ticket.friend'] === 1 && <p>And Tess got in because of your tap.</p>}
        </>
      )}
      <p className="card">End of the 7-week prototype. Thank you for playing.</p>
      {/* Up here, away from where the last "Finish" tap landed; it asks before erasing. */}
      <button onClick={onNew}>New game</button>
    </Screen>
  );
}
