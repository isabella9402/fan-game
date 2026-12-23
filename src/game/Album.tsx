// The albums: the seal comes off, the box opens, three cards turn over one at a time with a breath
// before each, then the preorder card.
import { useEffect, useRef, useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { cardName, type screenOf } from '../engine/stage-view';
import { Card, frameOf, scaleFor, Sprite } from './Sprite';
import { WORDS } from './strings';
import { useText } from './text';

type View = Extract<ReturnType<typeof screenOf>, { kind: 'album' }>;

const TEAR = ['sealed', 'tear1', 'tear2', 'torn', 'open'];
const TEAR_MS = 320;
/** The beat before a card turns. */
const WAIT_MS = 750;

export function Album({ view }: { view: View }) {
  const { lang, ui, rich, plain, dispatch } = useText();
  const [tear, setTear] = useState(view.flipped ? TEAR.length : 0);
  const [waiting, setWaiting] = useState(false);
  const [preorder, setPreorder] = useState<'no' | 'down' | 'up'>('no');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, then: () => void) => timers.current.push(setTimeout(then, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const flipped = view.flipped;
  const inside = tear >= TEAR.length;

  const open = () => {
    for (let i = 1; i < TEAR.length; i++) later(i * TEAR_MS, () => setTear(i));
    setTear(0.5);
    later((TEAR.length + 1) * TEAR_MS, () => setTear(TEAR.length));
  };

  const beat = (then: () => void) => {
    setWaiting(true);
    later(WAIT_MS, () => {
      setWaiting(false);
      then();
    });
  };

  // In steps of half a small card, which is a whole number of device pixels on every screen.
  const big = Math.min(200, Math.floor((window.innerHeight * 0.3 * (5 / 7)) / 40) * 40);
  const albumScale = scaleFor(frameOf('album', 'sealed')[2]!, Math.min(280, window.innerWidth - 40));
  const last = view.cards[flipped - 1];
  const faceUp = preorder === 'up' ? view.preorder : waiting || preorder === 'down' ? null : last;
  const done = preorder === 'up';

  return (
    <div className="sheet full album" data-screen="album" data-flipped={flipped} data-preorder={preorder}>
      {!inside ? (
        <>
          <p className="caption">{WORDS[lang].sealed}</p>
          <Sprite sheet="album" name={TEAR[Math.floor(tear)]!} scale={albumScale} className={tear === 0.5 ? 'shake' : ''} />
          <button className="wide primary" disabled={tear > 0} onClick={open}>
            {ui('ui.open')}
          </button>
        </>
      ) : (
        <>
          <ol className="pulls">
            {view.cards.map((card, i) => (
              <li key={i}>{i < flipped && !(waiting && i === flipped - 1) ? <Card id={card} width={52} /> : <Card id="back" width={52} />}</li>
            ))}
            <li className="extra">{preorder === 'up' ? <Card id={view.preorder} width={52} /> : <Card id="empty" width={52} />}</li>
          </ol>
          <div className={`stagecard ${waiting ? 'wait' : ''} ${preorder !== 'no' ? 'glow' : ''}`}>
            {/* The key restarts the turn for every card. */}
            <div key={`${flipped}.${preorder}.${faceUp ? 'up' : 'down'}`} className={faceUp ? 'turn' : ''}>
              <Card id={faceUp ?? 'back'} width={big} label={faceUp ? cardName(game, faceUp, lang) : undefined} />
            </div>
          </div>
          <p className="reaction" aria-live="polite">
            {waiting ? (
              <span className="dots">...</span>
            ) : preorder === 'down' ? (
              WORDS[lang].preorder
            ) : preorder === 'up' ? (
              <b>{plain(game.pack.ui['ui.pob']!) + ': ' + cardName(game, view.preorder, lang).replace(/ \(.*\)$/, '')}</b>
            ) : (
              flipped > 0 && rich(view.lines[flipped - 1]!)
            )}
          </p>
          {flipped < 3 ? (
            <button className="wide primary" disabled={waiting} onClick={() => beat(() => dispatch({ type: 'album/flip' }))}>
              {ui('ui.flip')}
            </button>
          ) : done ? (
            <button className="wide primary" onClick={() => dispatch({ type: 'album/close' })}>
              {ui('ui.continue')}
            </button>
          ) : (
            <button
              className="wide primary"
              disabled={waiting}
              onClick={() => (preorder === 'no' ? setPreorder('down') : beat(() => setPreorder('up')))}
            >
              {preorder === 'no' ? ui('ui.continue') : ui('ui.flip')}
            </button>
          )}
        </>
      )}
    </div>
  );
}
