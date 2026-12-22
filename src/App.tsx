// Plain debug view so the loop can be clicked through. The real screens replace this file.
import { useState } from 'react';
import { content } from './content/load';
import { COUNTDOWN_MS } from './engine/balance';
import { currentChat, currentEvent, legalActions, unreadPosts } from './engine/step';
import { freeSeats } from './engine/ticket';
import type { Action, RushState, SaveV1 } from './engine/types';
import { useGame } from './store';

const button = { minHeight: 44, margin: 4, padding: '8px 12px' };

const label = (a: Action) =>
  a.type === 'plan' ? `plan ${a.id}`
  : a.type === 'unplan' ? `remove slot ${a.slot + 1}`
  : a.type === 'choose' ? `choose ${a.choice}`
  : a.type === 'ticket/choose' ? `ticket ${a.tier}`
  : a.type;

function Rush({ rush, dispatch }: { rush: RushState; dispatch: (a: Action) => void }) {
  const [zeroAt, setZeroAt] = useState(0);
  // Seat list as of the last click; the real screen redraws it every frame.
  const [now, setNow] = useState(() => Date.now());
  // The press is timed by the event itself; seat map times are wall-clock.
  const clock = () => {
    const t = Date.now();
    setNow(t);
    return t;
  };
  return (
    <div>
      {rush.stage === 'countdown' && (
        <>
          <button style={button} onClick={(e) => setZeroAt(e.timeStamp + COUNTDOWN_MS)}>start countdown</button>
          {zeroAt > 0 && (
            <button style={button} onClick={(e) => dispatch({ type: 'ticket/press', at: e.timeStamp, zeroAt })}>
              press ({COUNTDOWN_MS / 1000}s after start)
            </button>
          )}
        </>
      )}
      {rush.stage === 'queue' && (
        <button style={button} onClick={() => dispatch({ type: 'ticket/openMap', at: clock() })}>open seat map</button>
      )}
      {rush.stage === 'map' &&
        freeSeats(rush, now).map((seat) => (
          <button key={seat} style={button} onClick={() => dispatch({ type: 'ticket/pick', at: clock(), seat })}>
            seat {seat + 1}
          </button>
        ))}
      {rush.stage === 'code' && (
        <button style={button} onClick={() => dispatch({ type: 'ticket/enter', at: clock(), code: rush.code! })}>
          type {rush.code}
        </button>
      )}
      {rush.stage !== 'won' && rush.stage !== 'lost' && (
        <button style={button} onClick={() => dispatch({ type: 'ticket/fakeLose' })}>fake a miss (prototype)</button>
      )}
    </div>
  );
}

function Story({ save }: { save: SaveV1 }) {
  const event = currentEvent(save, content);
  const chat = currentChat(save, content);
  if (event) {
    const { step, picked } = event;
    return (
      <p>
        {step.text?.en}
        {step.choices?.map((c) => <span key={c.id} style={{ display: 'block' }}>{c.id}: {c.text.en}</span>)}
        {step.choices?.find((c) => c.id === picked)?.reply?.en}
      </p>
    );
  }
  if (chat) {
    const { message, picked } = chat;
    return (
      <p>
        {message.text && `${message.from}: ${message.text.en}`}
        {message.choices?.map((c) => <span key={c.id} style={{ display: 'block' }}>{c.id}: {c.text.en}</span>)}
        {message.choices?.find((c) => c.id === picked)?.reply?.en}
      </p>
    );
  }
  return <ul>{unreadPosts(save, content).map((p) => <li key={p.id}>{p.account}: {p.text.en}</li>)}</ul>;
}

export function App() {
  const save = useGame((s) => s.save);
  const notice = useGame((s) => s.notice);
  const dispatch = useGame((s) => s.dispatch);
  const newGame = useGame((s) => s.newGame);
  const { week, phase, ref } = save.at;
  return (
    <main style={{ padding: 12 }}>
      <p>Prototype save: it will not carry over to the real game.</p>
      {notice && <p role="alert">Save problem: {notice}</p>}
      <p>
        week {week} · {phase} {ref} · energy {save.energy} · coins {save.money} · bond {save.bond.c} · ticket{' '}
        {save.ticket}
      </p>
      <p>plan: {save.plan.join(', ') || '-'} {save.rush && `· rush ${save.rush.stage} ${save.rush.group ?? ''}`}</p>
      {phase === 'milestone' ? ref === 'end' && <p>The end of the prototype.</p> : <Story save={save} />}
      {legalActions(save, content).map((a) => (
        <button key={label(a)} style={button} onClick={() => dispatch(a)}>{label(a)}</button>
      ))}
      {phase === 'milestone' && save.rush && <Rush key={week} rush={save.rush} dispatch={dispatch} />}
      <p><button style={button} onClick={newGame}>new game</button></p>
    </main>
  );
}
