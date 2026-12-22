// The ticket rush. Draws whatever save.rush says; every rule is the engine's.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { content } from '../../content/load';
import * as B from '../../engine/balance';
import { legalActions } from '../../engine/step';
import { freeSeats, travelCost, tripCost } from '../../engine/ticket';
import type { Action, RushState, SaveV1, Tier } from '../../engine/types';
import { RelaxedToggle, Toggle } from '../../apps/Panels';
import { gameStore, useGame } from '../../store';
import { scheduleCountdown } from '../../ui/audio';
import { noteTicket, sayOffset, prefs, usePrefs } from '../../ui/prefs';
import { Screen, useReady } from '../../ui/Screen';

const QUEUE_WAIT_MS = 3000; // long enough to read your place in the queue
const GROUP = { front: 'Front of the queue', middle: 'Middle of the queue', back: 'Back of the queue' };
const TIERS: [Tier, string][] = [
  ['normal', 'Standard seat'],
  ['near', 'Close to stage'],
];

const send = (action: Action) => gameStore().getState().dispatch(action);

function Frame({ save, rush, children, actions }: { save: SaveV1; rush: RushState; children: ReactNode; actions?: ReactNode }) {
  const muted = usePrefs((p) => p.muted);
  const over = rush.stage === 'won' || rush.stage === 'lost';
  return (
    <Screen name={`ticket-${rush.stage}`} actions={actions}>
      {!over && (
        <div className="rush-tools">
          <button
            className="proto-button"
            onClick={() => {
              noteTicket({ week: save.at.week, result: 'faked' });
              send({ type: 'ticket/fakeLose' });
            }}
          >
            Prototype: fake a miss
          </button>
          {rush.stage === 'countdown' && <Toggle label="Sound" on={!muted} onChange={(v) => prefs.setState({ muted: !v })} />}
        </div>
      )}
      {children}
    </Screen>
  );
}

function Choose({ save, rush }: { save: SaveV1; rush: RushState }) {
  const ready = useReady(600);
  const legal = legalActions(save, content);
  const proxy = legal.some((a) => a.type === 'ticket/proxy');
  return (
    <Frame
      save={save}
      rush={rush}
      actions={
        <>
          {proxy && (
            <button className={ready ? 'primary' : 'primary guard'} disabled={!ready} onClick={() => send({ type: 'ticket/proxy' })}>
              Click for Jo (costs you nothing)
            </button>
          )}
          {TIERS.map(([tier, name]) => {
            const open = legal.some((a) => a.type === 'ticket/choose' && a.tier === tier);
            return (
              <button key={tier} className={open && !ready ? 'choice guard' : 'choice'} data-tier={tier} disabled={!ready || !open} onClick={() => send({ type: 'ticket/choose', tier })}>
                <span>
                  {name}: {tripCost(tier, rush.close)} coins
                </span>
                <small>
                  ticket {B.TICKET_PRICE[tier]} + travel {travelCost(rush.close)}
                  {ready && !open && ', not enough coins'}
                </small>
              </button>
            );
          })}
        </>
      }
    >
      <h2>{rush.round === 'first' ? 'Tickets go on sale' : 'Returned tickets'}</h2>
      <p>
        {proxy
          ? 'You cannot afford the trip this time. Jo can, so you can hunt her seat.'
          : 'Pick a seat type. You only pay if you get one.'}
      </p>
      {rush.round === 'returns' && <p>Fewer seats, fewer rivals. No countdown this time.</p>}
      {rush.close && <p className="muted">Jo shares her room and opens a second tab for you.</p>}
      <RelaxedToggle />
    </Frame>
  );
}

function Countdown({ save, rush }: { save: SaveV1; rush: RushState }) {
  // Same clock as event.timeStamp, which is what the press is judged by.
  const [zeroAt] = useState(() => performance.now() + B.COUNTDOWN_MS);
  const ready = useReady(800);
  const ring = useRef<HTMLDivElement>(null);
  const [digit, setDigit] = useState(Math.ceil(B.COUNTDOWN_MS / 1000));

  useEffect(() => scheduleCountdown(zeroAt - performance.now()), [zeroAt]);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const left = Math.max(0, zeroAt - performance.now());
      // The ring shrinks onto the target circle exactly at zero.
      if (ring.current) ring.current.style.transform = `scale(${0.5 + (0.5 * left) / B.COUNTDOWN_MS})`;
      setDigit(Math.ceil(left / 1000));
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [zeroAt]);

  const press = (at: number) => {
    if (!ready) return;
    noteTicket({ week: save.at.week, offsetMs: at - zeroAt });
    send({ type: 'ticket/press', at, zeroAt });
  };
  return (
    <Frame
      save={save}
      rush={rush}
      actions={
        <button
          className="primary big"
          disabled={!ready}
          // Pointer down is the moment the thumb lands; click would add the lift time.
          onPointerDown={(e) => press(e.timeStamp)}
          onClick={(e) => e.detail === 0 && press(e.timeStamp)}
        >
          {ready ? 'CLICK' : 'Get ready…'}
        </button>
      }
    >
      <p className="center">Click once, when the ring meets the circle. Only one press counts.</p>
      <div className="dial">
        <div className="ring" ref={ring} />
        <div className="target" />
        <b data-testid="digit">{digit || 'NOW'}</b>
      </div>
    </Frame>
  );
}

function Queue({ save, rush }: { save: SaveV1; rush: RushState }) {
  const offset = usePrefs((p) => p.runs.at(-1)?.tickets.find((t) => t.week === save.at.week)?.offsetMs);
  useEffect(() => {
    const id = setTimeout(
      () => send({ type: 'ticket/openMap', at: Date.now(), relaxed: prefs.getState().relaxed }),
      QUEUE_WAIT_MS,
    );
    return () => clearTimeout(id);
  }, [rush.tabUsed]);
  return (
    <Frame save={save} rush={rush}>
      {rush.tabUsed ? (
        <>
          <h2>Jo's tab is in!</h2>
          <div className="bubble">
            <small>Jo</small>
            <p>MY TAB. use my tab. same place in line, GO</p>
          </div>
        </>
      ) : (
        <>
          <h2>{rush.round === 'first' ? 'In the queue' : 'Opening the returns'}</h2>
          {rush.group && <p className="big-text">{GROUP[rush.group]}</p>}
          {offset !== undefined && rush.round === 'first' && <p className="muted">You pressed {sayOffset(offset)}.</p>}
        </>
      )}
      <div className="progress">
        <i style={{ animationDuration: `${QUEUE_WAIT_MS}ms` }} />
      </div>
      <p className="center muted">The seat map opens by itself. Do not leave.</p>
    </Frame>
  );
}

/** Redraws when the number of free seats changes, and tells the engine when time has bitten. */
function useFreeSeats(rush: RushState) {
  const [, setCount] = useState(0);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const at = Date.now();
      const free = freeSeats(rush, at);
      if (!free.length || (rush.stage === 'code' && !free.includes(rush.seat!))) send({ type: 'ticket/tick', at });
      setCount(free.length);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [rush]);
  return freeSeats(rush, Date.now());
}

function SeatMap({ save, rush }: { save: SaveV1; rush: RushState }) {
  const free = useFreeSeats(rush);
  return (
    <Frame save={save} rush={rush}>
      <p className="seat-head" role="status">
        <b>{free.length} free</b> · tap one now
      </p>
      {rush.misses > 0 && <p className="alert">Someone took your seat while you typed. Pick another.</p>}
      <div className="thumb-zone">
        <div className="stage-label">STAGE</div>
        <div className="seats">
          {Array.from({ length: B.SEAT_GRID }, (_, seat) => {
            const open = free.includes(seat);
            return (
              <button
                key={seat}
                className={open ? 'seat free' : 'seat'}
                disabled={!open}
                aria-label={`Seat ${seat + 1}, ${open ? 'free' : 'gone'}`}
                onClick={() => send({ type: 'ticket/pick', at: Date.now(), seat })}
              >
                {open ? '○' : '×'}
              </button>
            );
          })}
        </div>
        <p className="legend">
          <span className="key free">○</span> free <span className="key">×</span> gone <span className="key yours">★</span> yours
        </p>
      </div>
    </Frame>
  );
}

function Code({ save, rush }: { save: SaveV1; rush: RushState }) {
  const free = useFreeSeats(rush);
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const key = (k: string) => {
    setWrong(false);
    if (k === '⌫') return setTyped((t) => t.slice(0, -1));
    const next = typed + k;
    if (next.length < B.CODE_LENGTH) return setTyped(next);
    send({ type: 'ticket/enter', at: Date.now(), code: next });
    setTyped('');
    setWrong(gameStore().getState().save.rush?.stage === 'code');
  };
  useEffect(() => {
    // PC only: the phone keyboard never opens because there is no input field.
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) key(e.key);
      else if (e.key === 'Backspace') key('⌫');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <Frame
      save={save}
      rush={rush}
      actions={
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) =>
            k ? (
              <button key={k} aria-label={k === '⌫' ? 'Delete' : k} onClick={() => key(k)}>
                {k}
              </button>
            ) : (
              <i key="gap" />
            ),
          )}
        </div>
      }
    >
      <p className="seat-head">
        <span className="key yours">★</span> Seat {rush.seat! + 1} · {free.length} free
      </p>
      <div className="code-row">
        {/* Same layout as the map, so the seat at stake stays in sight. */}
        <div className="mini" aria-hidden="true">
          {Array.from({ length: B.SEAT_GRID }, (_, seat) => {
            const kind = seat === rush.seat ? 'yours' : free.includes(seat) ? 'free' : 'gone';
            return (
              <span key={seat} className={`key ${kind}`}>
                {{ yours: '★', free: '○', gone: '×' }[kind]}
              </span>
            );
          })}
        </div>
        <div>
          <p className="center">Type to keep it:</p>
          <p className="code" data-testid="code">
            {rush.code}
          </p>
          <p className="typed" aria-live="polite">
            {Array.from({ length: B.CODE_LENGTH }, (_, i) => (
              <span key={i}>{typed[i] ?? ''}</span>
            ))}
          </p>
        </div>
      </div>
      {wrong && <p className="alert">Wrong code. Try again.</p>}
    </Frame>
  );
}

function Result({ save, rush }: { save: SaveV1; rush: RushState }) {
  const ready = useReady(800);
  const won = rush.stage === 'won';
  const first = rush.round === 'first';
  const stat = usePrefs((p) => p.runs.at(-1)?.tickets.find((t) => t.week === save.at.week));
  useEffect(() => {
    noteTicket({ week: save.at.week, result: won ? (rush.proxy ? 'friend' : 'won') : 'lost' });
  }, [save.at.week, won, rush.proxy]);
  // What happened, so a miss can be understood.
  const facts = [
    stat?.result === 'faked' && 'You used the prototype "fake a miss" button.',
    rush.group && first && `${GROUP[rush.group]}${stat?.offsetMs === undefined ? '' : `: you pressed ${sayOffset(stat.offsetMs)}`}.`,
    rush.misses > 0 && `Seats taken while you typed: ${rush.misses}.`,
    rush.tabUsed && "Jo's second tab was used.",
  ].filter(Boolean);
  return (
    <Frame
      save={save}
      rush={rush}
      actions={
        <button className={ready ? 'primary' : 'primary guard'} disabled={!ready} onClick={() => send({ type: 'continue' })}>
          Continue
        </button>
      }
    >
      {won && rush.proxy && (
        <>
          <h2>You got Jo her seat!</h2>
          <p>{first ? 'Yours can still come: returned tickets open next week.' : 'You will be with her on the phone on concert night.'}</p>
        </>
      )}
      {won && !rush.proxy && (
        <>
          <h2>★ You got a seat!</h2>
          <p>
            Seat {rush.seat! + 1}. {tripCost(rush.tier!, rush.close)} coins paid for ticket and travel.
          </p>
        </>
      )}
      {!won && (
        <>
          <h2>{first ? 'Sold out this round' : 'No seat this year'}</h2>
          <p>
            {first
              ? 'Returned tickets open next week. Fewer seats, fewer rivals.'
              : 'Concert night will be at home, with Jo on the phone.'}
          </p>
          <p>Your coins stay with you.</p>
        </>
      )}
      {facts.length > 0 && (
        <ul className="card facts">
          {facts.map((f) => (
            <li key={String(f)}>{f}</li>
          ))}
        </ul>
      )}
    </Frame>
  );
}

export function Ticket({ save }: { save: SaveV1 }) {
  const rush = useGame((s) => s.save.rush);
  if (!rush) return null;
  const View = { choose: Choose, countdown: Countdown, queue: Queue, map: SeatMap, code: Code, won: Result, lost: Result }[
    rush.stage
  ];
  return <View key={`${save.at.week}.${rush.stage}`} save={save} rush={rush} />;
}
