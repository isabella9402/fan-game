// STAGE CLEAR, with the card or with the empty slot.
import { STAGE3 as game } from '../content/stage';
import type { screenOf } from '../engine/stage-view';
import atlas from '../assets/s3/index.json';
import { Card, frameOf, Sprite, wholeFor } from './Sprite';
import { useText } from './text';

type View = Extract<ReturnType<typeof screenOf>, { kind: 'clear' }>;

export function Clear({ view }: { view: View }) {
  const { ui, rich, plain, dispatch } = useText();
  const got = view.result !== 'missed';
  const [, , w = 0, h = 0] = frameOf('clear', 'got');
  // The frame's window is drawn to the size of a large card: one number for both.
  const pixels = wholeFor(w, Math.min(288, window.innerWidth - 32, (window.innerHeight * 0.5 * w) / h));
  const scale = pixels / (window.devicePixelRatio || 1);
  const [cx = 0, cy = 0] = atlas.clear.cardAt;
  return (
    <div className="sheet full clear" data-screen="clear" data-result={view.result}>
      <div className="scroll body">
        <p className="stagename">{plain(view.title)}</p>
        <div className="prize" style={{ width: w * scale, height: h * scale }}>
          <Sprite sheet="clear" name={got ? 'got' : 'miss'} scale={scale} />
          {got && view.target && (
            <>
              <span className="pop" style={{ left: cx * scale, top: cy * scale }}>
                <Card id={view.target} pixels={pixels} large />
              </span>
              <Sprite sheet="clear" name="got.front" scale={scale} />
            </>
          )}
          <h1 style={{ height: h * 0.22 * scale }}>{ui('ui.stageclear')}</h1>
        </div>
        <p>{rich(view.text)}</p>
        <p className="next">{rich(view.next)}</p>
        {view.side.map((id) => {
          const quest = game.pack.stage.quests.find((q) => q.id === id);
          return quest ? (
            <p key={id} className="side">
              ✓ {plain(quest.title)}
            </p>
          ) : null;
        })}
      </div>
      <button className="wide primary" onClick={() => dispatch({ type: 'clear/close' })}>
        {ui('ui.continue')}
      </button>
    </div>
  );
}
