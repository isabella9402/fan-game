// The bag and the binder: the wallet, the things, and every card.
import { STAGE3 as game } from '../content/stage';
import { cardName } from '../engine/stage-view';
import type { CardId } from '../engine/content';
import atlas from '../assets/s3/index.json';
import { Card, frameOf, Icon, Sprite, wholeFor } from './Sprite';
import { WORDS } from './strings';
import { useText } from './text';

export function Bag({ close }: { close: () => void }) {
  const { lang, save, ui, plain } = useText();
  const owned = (Object.keys(save.cards) as CardId[]).filter((id) => save.cards[id]).sort();
  const things = game.pack.stage.items.filter((item) => (save.items as Record<string, number | undefined>)[item.id]);
  // The page's pockets are drawn to the size of a small card: one number for both.
  const pixels = wholeFor(frameOf('binder', 'page')[2]!, Math.min(224, window.innerWidth - 80));
  const scale = pixels / (window.devicePixelRatio || 1);
  const slots = atlas.binder.slots as unknown as Record<string, number[]>;
  // One slot per member; a second version goes in the extra slot.
  const placed = new Map<string, CardId>();
  for (const id of [...owned].reverse()) {
    const member = id.split('.')[1]!;
    const slot = !placed.has(member) ? member : !placed.has('extra') ? 'extra' : null;
    if (slot) placed.set(slot, id);
  }
  return (
    <div className="sheet full bag" data-screen="bag">
      <header>
        <h2>
          {ui('ui.bag')} · {ui('ui.binder')}
        </h2>
        <button onClick={close} data-do="close">
          {ui('ui.close')}
        </button>
      </header>
      <div className="scroll body">
        <p className="wallet">
          <Icon name="coin" /> {ui('ui.wallet')}: <b>{ui('ui.coins', { n: String(save.money) })}</b>
        </p>
        <h3>{WORDS[lang].items}</h3>
        {things.length === 0 && <p>{WORDS[lang].none}</p>}
        <ul className="things">
          {things.map((item) => (
            <li key={item.id}>
              <Icon name={item.id} />
              {plain(item.name)} ×{(save.items as Record<string, number>)[item.id]}
            </li>
          ))}
        </ul>
        <h3>{WORDS[lang].cards}</h3>
        {owned.length === 0 && <p>{WORDS[lang].none}</p>}
        {owned.length > 0 && (
          <ul className="cards">
            {owned.map((id) => {
              const mine = id.split('.')[1] === save.bias;
              return (
                <li key={id}>
                  <Card id={id} width={56} sleeve={mine && !!save.items.sleeves} toploader={mine && !!save.items.toploader} />
                  <small>
                    {cardName(game, id, lang)} ×{save.cards[id]}
                  </small>
                </li>
              );
            })}
          </ul>
        )}
        <Sprite sheet="binder" name="page" scale={scale} className="binder">
          {[...placed].map(([slot, id]) => (
            <span key={slot} style={{ left: slots[slot]![0]! * scale, top: slots[slot]![1]! * scale }}>
              <Card id={id} pixels={pixels} />
            </span>
          ))}
        </Sprite>
      </div>
    </div>
  );
}
