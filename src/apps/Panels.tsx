// Overlays: settings, prototype stats, new-game confirm.
import { Screen } from '../ui/Screen';
import { prefs, usePrefs, type TicketStat } from '../ui/prefs';

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button className="toggle" aria-pressed={on} onClick={() => onChange(!on)}>
      <span>{label}</span>
      <b>{on ? 'On' : 'Off'}</b>
    </button>
  );
}

/** The numbers to compare with the bot's assumed player (ticketing.md, i). */
function attempt(t: TicketStat) {
  const parts = [
    `Week ${t.week} ticket: ${t.result === 'friend' ? 'won for Tess' : (t.result ?? 'not finished')}`,
    t.reason && `reason ${t.reason}`,
    t.ownReason && t.ownReason !== t.reason && `own machine ${t.ownReason}`,
    t.number !== undefined && `queue number ${t.number}`,
    t.captchaS !== undefined && `security characters ${t.captchaS.toFixed(1)} s`,
    t.firstTapS !== undefined && `first seat tap ${t.firstTapS.toFixed(1)} s`,
    t.hitTaken !== undefined && `already taken ${t.hitTaken}`,
  ];
  return parts.filter(Boolean).join(', ');
}

export function Settings({ onClose, onTitle, onStats }: { onClose: () => void; onTitle?: () => void; onStats?: () => void }) {
  const muted = usePrefs((p) => p.muted);
  return (
    <Screen
      name="settings"
      actions={
        <>
          {onStats && <button onClick={onStats}>Prototype stats</button>}
          {onTitle && <button onClick={onTitle}>Title screen</button>}
          <button className="primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <h2>Settings</h2>
      <Toggle label="Sound" on={!muted} onChange={(v) => prefs.setState({ muted: !v })} />
      <p className="muted">Relaxed mode is chosen when you sit down to buy tickets.</p>
      <p className="muted">No sound on iPhone? Check the silent switch.</p>
    </Screen>
  );
}

export function Stats({ onClose }: { onClose: () => void }) {
  const runs = usePrefs((p) => p.runs);
  return (
    <Screen
      name="stats"
      actions={
        <button className="primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <h2>Prototype stats</h2>
      {runs.length === 0 && <p className="muted">No runs yet.</p>}
      {runs
        .map((run, i) => (
          <div key={run.started} className="card">
            <b>
              Run {i + 1} · {new Date(run.started).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
            </b>
            <ul className="stats">
              {Object.entries(run.weeks).map(([week, seconds]) => (
                <li key={week}>
                  Week {week}: {Math.round(seconds)} s
                </li>
              ))}
              {run.tickets.map((t) => (
                <li key={`t${t.week}`}>{attempt(t)}</li>
              ))}
            </ul>
          </div>
        ))
        .reverse()}
    </Screen>
  );
}

export function Confirm({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <Screen
      name="confirm"
      actions={
        <>
          <button onClick={onYes}>Erase and start over</button>
          <button className="primary" onClick={onNo}>
            Keep my game
          </button>
        </>
      }
    >
      <h2>Start a new game?</h2>
      <p>Your saved game will be erased.</p>
    </Screen>
  );
}
