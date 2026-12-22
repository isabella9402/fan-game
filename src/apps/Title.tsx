import { Screen } from '../ui/Screen';

export function Title({
  hasSave,
  onContinue,
  onStart,
  onNew,
  onSettings,
  onStats,
}: {
  hasSave: boolean;
  onContinue: () => void;
  onStart: () => void;
  onNew: () => void;
  onSettings: () => void;
  onStats: () => void;
}) {
  return (
    <Screen
      name="title"
      actions={
        <>
          {hasSave ? (
            <>
              <button className="primary" onClick={onContinue}>
                Continue
              </button>
              <button onClick={onNew}>New game</button>
            </>
          ) : (
            <button className="primary" onClick={onStart}>
              Start
            </button>
          )}
          <div className="row">
            <button onClick={onSettings}>Settings</button>
            <button onClick={onStats}>Prototype stats</button>
          </div>
        </>
      }
    >
      <div className="title">
        <h1>Fan life</h1>
        <p className="muted">Seven weeks until concert night.</p>
        <p className="proto">PROTOTYPE: this save will not carry over</p>
      </div>
    </Screen>
  );
}
