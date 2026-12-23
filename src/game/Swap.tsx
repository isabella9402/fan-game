// The swap meet: a small sign over every trader, what is left and what is wanted kept in sight, the
// panel of the trader being talked to, and all six signs side by side.
import { useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { cardName, speakerName } from '../engine/stage-view';
import type { CardId } from '../engine/content';
import type { Swap as Meet, TraderId } from '../engine/model';
import type { screenOf } from '../engine/stage-view';
import { Card } from './Sprite';
import { WORDS } from './strings';
import { useText } from './text';

type View = Extract<ReturnType<typeof screenOf>, { kind: 'swap' }>;

/** One trade as two thumbnails: what they have, what they want for it. */
function Pair({ have, want, holding, width }: { have: CardId; want: CardId; holding: boolean; width: number }) {
  return (
    <span className="pair">
      <Card id={have} width={width} />
      <span className="arrow" aria-hidden="true">
        ⇄
      </span>
      <span className={holding ? 'mine' : ''}>
        <Card id={want} width={width} />
      </span>
    </span>
  );
}

/** Each trader's sign, held out to the side so that no one and no other sign is covered. A tap on one walks up to its owner. */
export function Signs({ talk }: { talk: (who: TraderId) => void }) {
  const { lang, save, ui } = useText();
  return (
    <>
      {save.challenge?.traders.map((t) => (
        <span key={t.who} className="anchor" data-anchor={`sign=${t.who}`}>
          <button
            className={`sign ${t.done ? 'done' : ''}`}
            data-sign={t.who}
            aria-label={`${speakerName(save, game, t.who)![lang]}: ${ui('ui.have')} ${cardName(game, t.have, lang)}, ${ui('ui.want')} ${cardName(game, t.want, lang)}`}
            onClick={() => talk(t.who)}
          >
            <Pair have={t.have} want={t.want} holding={!t.done && !!save.cards[t.want]} width={30} />
            {t.done && <span className="check">✓</span>}
          </button>
        </span>
      ))}
    </>
  );
}

/** Top of the screen for as long as the meet lasts. */
export function SwapBar({ view, signs, stop }: { view: View; signs: () => void; stop: () => void }) {
  const { lang, ui } = useText();
  return (
    <div className="panel swapbar" data-screen="swapbar">
      <Card id={view.target} width={32} label={cardName(game, view.target, lang)} />
      <span className="status">
        <b>{ui('ui.trades.left', { n: String(view.left) })}</b>
        <small>
          {ui('ui.have')} ⇄ {ui('ui.want')}
        </small>
      </span>
      <button onClick={signs} data-do="signs">
        {WORDS[lang].signs}
      </button>
      <button onClick={stop} data-do="stop">
        {WORDS[lang].stop}
      </button>
    </div>
  );
}

export function AllSigns({ meet, talk, close }: { meet: Meet; talk: (who: TraderId) => void; close: () => void }) {
  const { lang, save, ui } = useText();
  const owned = (Object.keys(save.cards) as CardId[]).filter((id) => save.cards[id]);
  return (
    <div className="sheet full allsigns" data-screen="signs">
      <header>
        <h2>
          {ui('ui.trades.left', { n: String(meet.left) })}
        </h2>
        <button onClick={close} data-do="close">
          {ui('ui.close')}
        </button>
      </header>
      <p className="legend">
        {ui('ui.have')} ⇄ {ui('ui.want')}
      </p>
      <div className="grid scroll">
        {meet.traders.map((t) => (
          <button key={t.who} className={`offer ${t.done ? 'done' : ''}`} data-offer={t.who} onClick={() => talk(t.who)}>
            <b>{speakerName(save, game, t.who)![lang]}</b>
            <Pair have={t.have} want={t.want} holding={!t.done && !!save.cards[t.want]} width={53} />
            <small>{t.done ? `✓ ${WORDS[lang].traded}` : save.cards[t.want] ? `● ${WORDS[lang].youHave}` : ' '}</small>
          </button>
        ))}
      </div>
      <div className="mycards">
        <b>{WORDS[lang].youHave}</b>
        <span className="row">
          <span className="wanted">
            {ui('ui.want')}
            <Card id={meet.target} width={32} label={cardName(game, meet.target, lang)} />
          </span>
          {owned.map((id) => (
            <span key={id} className="owned">
              <Card id={id} width={32} label={cardName(game, id, lang)} />
              {save.cards[id]! > 1 && <i>×{save.cards[id]}</i>}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export function TraderPanel({ view }: { view: View & { at: NonNullable<View['at']> } }) {
  const { lang, save, ui, rich, dispatch } = useText();
  const [asking, setAsking] = useState(false);
  const { at } = view;
  const vars = at.vars[lang];
  const sure = asking && at.canTrade;
  return (
    <div className="sheet bottomsheet trader" data-screen="trader" data-who={at.who}>
      <h2>
        {speakerName(save, game, at.who)![lang]}
        <small>{ui('ui.trades.left', { n: String(view.left) })}</small>
      </h2>
      <p>{rich(at.sign, vars)}</p>
      <div className="exchange">
        {/* The same way round as the signs: what they have, then what they want. */}
        <figure>
          <Card id={at.have} width={64} />
          <figcaption>
            {ui('ui.have')}
            <b>{vars.have}</b>
          </figcaption>
        </figure>
        <span className="arrow" aria-hidden="true">
          ⇄
        </span>
        <figure>
          <Card id={at.want} width={64} />
          <figcaption>
            {ui('ui.want')}
            <b>{vars.want}</b>
          </figcaption>
        </figure>
      </div>
      <p className="reply">{rich(sure ? at.confirm : at.reply, vars)}</p>
      <div className="buttons">
        <button
          data-do="leave"
          onClick={() => {
            if (sure) setAsking(false);
            else dispatch({ type: 'swap/leave' });
          }}
        >
          {sure ? ui('ui.cancel') : ui('ui.walk')}
        </button>
        {at.canTrade && (
          <button
            className="primary"
            data-do={sure ? 'confirm' : 'trade'}
            onClick={() => {
              if (!sure) return setAsking(true);
              setAsking(false);
              dispatch({ type: 'swap/trade' });
            }}
          >
            {sure ? ui('ui.yes') : ui('ui.trade')}
          </button>
        )}
      </div>
    </div>
  );
}
