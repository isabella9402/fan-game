// SeatPop, the ticket app. Draws rushView(save, now) and explains from rushReport; every rule,
// clock and number is the engine's.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as B from '../../engine/balance';
import { rushReport, rushView } from '../../engine/step';
import type { RushView } from '../../engine/view';
import type { SaveV2, Section, TicketAction } from '../../engine/types';
import { Toggle } from '../../apps/Panels';
import { gameStore, useGame } from '../../store';
import { scheduleCountdown } from '../../ui/audio';
import { screenAge } from '../../ui/guard';
import { noteTicket, prefs, usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { earlierWin, happened, tryNext } from './explain';
import { Ko, Slot } from './parts';
import { joBanner, NOTICES, S, seatsLeft, sectionName } from './strings';

type WithoutAt<T> = T extends unknown ? Omit<T, 'at'> : never;

/** One clock for every action: the wall clock, read inside the tap. */
const send = (action: WithoutAt<TicketAction>) =>
  gameStore().getState().dispatch({ ...action, at: Date.now() } as TicketAction);

/**
 * Redraws every frame, after the engine has applied the time that has passed: the save must never
 * trail the picture, or the tap guard would arm after a new screen is already under the thumb.
 */
function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      // A tick that changes nothing writes nothing.
      if (!document.hidden) send({ type: 'ticket/tick' });
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return now;
}

function Frame({
  name,
  view,
  side,
  children,
  actions,
}: {
  name: string;
  view: RushView;
  side?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const over = view.stage === 'won' || view.stage === 'lost';
  return (
    <Screen name={`ticket-${name}`} actions={actions}>
      <header className="app-bar">
        <b>SeatPop</b>
        {view.onJoTab && !over && <span className="chip">Jo's tab</span>}
        {view.relaxed && <span className="chip">Relaxed</span>}
        <span className="side">{side}</span>
      </header>
      {children}
    </Screen>
  );
}

// ---------- 0. sit down ----------

function Sit({ view }: { view: RushView }) {
  const relaxed = usePrefs((p) => p.relaxed);
  const muted = usePrefs((p) => p.muted);
  const night = view.round === 'returns';
  const choose = (value: boolean) => prefs.setState({ relaxed: value });
  return (
    <Frame
      name="sit"
      view={view}
      actions={
        <button className="primary" onClick={() => send({ type: 'ticket/sit', relaxed })}>
          {view.proxy ? 'Sit down and tap for Tess' : 'Sit down'}
        </button>
      }
    >
      <h2>{view.proxy ? 'Tap for Tess' : night ? 'The night round' : 'Ticket day'}</h2>
      {view.proxy && (
        <p>
          You cannot afford a trip this time, so you hunt a seat for Tess with her saved card. Sections B and C only. You pay
          nothing.
        </p>
      )}
      {night ? (
        <p>Unpaid bookings are canceled at 2 a.m. A few seats come back, one at a time. You watch, and tap.</p>
      ) : (
        <p>Once you sit down the clock runs, like the real thing. Do not reload the page.</p>
      )}
      <div className="modes" role="group" aria-label="Speed">
        {[
          [false, 'Normal', 'Real ticket-day speed'],
          [true, 'Relaxed', 'Slower seats, more time'],
        ].map(([value, name, note]) => (
          <button key={String(name)} aria-pressed={relaxed === value} onClick={() => choose(value as boolean)}>
            <b>{name}</b>
            <small>{note}</small>
          </button>
        ))}
      </div>
      <Toggle label="Countdown sound" on={!muted} onChange={(v) => prefs.setState({ muted: !v })} />
    </Frame>
  );
}

// ---------- 1 and 2. prepare and press ----------

/** Beeps only once the server clock shows the countdown: nothing else may tell the time. */
function useRingBeep(ring: number | null) {
  const counting = ring !== null;
  const left = useRef(0);
  left.current = (ring ?? 0) * B.RING_S * 1000;
  const cancel = useRef(() => {});
  useEffect(() => {
    if (counting) cancel.current = scheduleCountdown(left.current);
  }, [counting]);
  // Leaving early (a press before zero) silences the rest.
  useEffect(() => () => cancel.current(), []);
}

const BOOK_MS = 500;
const SEAT_MS = 300;

/** The booking press counts the moment the thumb lands. */
function Book() {
  const book = () => send({ type: 'ticket/book' });
  return (
    <button
      className="primary big"
      data-instant={BOOK_MS}
      onPointerDown={() => {
        // Only a tap carried over from the screen before is ignored; mashing counts after that.
        if (screenAge() >= BOOK_MS) book();
      }}
      onClick={(e) => e.detail === 0 && book()}
    >
      <Ko t={S.book} />
    </button>
  );
}

function Prep({ view }: { view: RushView }) {
  useRingBeep(view.ring);
  if (view.notOpen)
    return (
      <Frame name="notopen" view={view} side={view.phoneClock}>
        <div className="page-message">
          <Ko t={S.notOpen} className="headline" />
          <button className="wide" onClick={() => send({ type: 'ticket/refresh' })}>
            <Ko t={S.refresh} />
          </button>
        </div>
      </Frame>
    );
  return (
    <Frame
      name="prep"
      view={view}
      actions={
        view.needsLogin ? (
          <button className="primary big" onClick={() => send({ type: 'ticket/login' })}>
            <Ko t={S.logIn} />
          </button>
        ) : view.canBook ? (
          <Book />
        ) : (
          <button className="big" disabled>
            <Ko t={S.wait} />
          </button>
        )
      }
    >
      <p className="opens">
        <Ko t={S.opens} />
        <b>{view.openClock} (KST)</b>
      </p>
      <div className="clocks">
        {view.clockOpen && (
          <div className="ring-box" aria-hidden="true">
            <i className="ring" style={{ transform: `scale(${view.ring === null ? 1 : 0.4 + 0.6 * view.ring})` }} hidden={view.ring === null} />
            <i className="target" />
          </div>
        )}
        <div>
          <p className="phone-clock">
            Your phone <b data-testid="phone-clock">{view.phoneClock}</b>
          </p>
          {view.serverClock ? (
            <>
              <p className="server-clock">
                <Ko t={S.serverTime} />
                <b data-testid="server-clock">{view.serverClock}</b>
              </p>
              <p className="skew">
                Your phone is {Math.abs(view.phoneSkewS!).toFixed(1)} s {view.phoneSkewS! > 0 ? 'fast' : 'slow'}
              </p>
            </>
          ) : (
            <p className="skew">Your phone clock may be off.</p>
          )}
        </div>
      </div>
      {view.needsLogin && <p className="alert">You pressed before logging in. Log in now.</p>}
      <ul className="tasks">
        {/* After an early press without login, the big button is the login button. */}
        {!view.needsLogin && (
        <li>
          {view.loggedIn ? (
            <p className="done">
              ✓ <Ko t={S.loggedIn} />
            </p>
          ) : (
            <button onClick={() => send({ type: 'ticket/login' })}>
              <Ko t={S.logIn} />
            </button>
          )}
        </li>
        )}
        <li>
          <Ko t={S.method} className="label" />
          {view.proxy ? (
            <span className="done">✓ Tess's card</span>
          ) : (
            (['card', 'bank'] as const).map((method) => (
              <button key={method} aria-pressed={view.method === method} onClick={() => send({ type: 'ticket/method', method })}>
                <Ko t={S[method]} />
              </button>
            ))
          )}
        </li>
        <li>
          {view.clockOpen ? (
            <p className="done">
              ✓ <Ko t={S.serverTime} />
            </p>
          ) : (
            <button onClick={() => send({ type: 'ticket/clock' })}>
              <Ko t={S.serverTime} />
            </button>
          )}
        </li>
      </ul>
    </Frame>
  );
}

// ---------- 3. queue ----------

function Queue({ view }: { view: RushView }) {
  const [asking, setAsking] = useState(false);
  return (
    <Frame name="queue" view={view} side={view.phoneClock}>
      <div className="page-message">
        <Ko t={S.waiting} className="headline" />
        <Ko t={S.place} />
        <b className="number" data-testid="queue-number">
          {view.queueNumber!.toLocaleString('en-US')}
        </b>
        <div className="progress">
          <i style={{ transform: `scaleX(${view.queueProgress})` }} />
        </div>
        <Ko t={S.wait} />
        <Ko t={S.refreshResets} className="warning" />
      </div>
      <button className="wide trap" onClick={() => setAsking(true)}>
        <Ko t={S.refresh} />
      </button>
      {asking && (
        <div className="dialog" role="alertdialog">
          <div>
            <Ko t={S.refreshAsk} className="headline" />
            <Ko t={S.refreshResets} />
            <div className="row">
              <button className="primary" onClick={() => setAsking(false)}>
                <Ko t={S.cancel} />
              </button>
              <button
                onClick={() => {
                  setAsking(false);
                  send({ type: 'ticket/refresh' });
                }}
              >
                <Ko t={S.ok} />
              </button>
            </div>
          </div>
        </div>
      )}
    </Frame>
  );
}

// ---------- 4. security characters ----------

/** A tilt from the letter itself, so it holds still between frames. */
const tilt = (letter: string, i: number) => ((letter.charCodeAt(0) * 37 + i * 53) % 61) - 30;

const nightLeft = (view: RushView) =>
  view.nightSecondsLeft === null ? null : (
    <b className="seconds" data-testid="night-left">
      {Math.ceil(view.nightSecondsLeft)} s
    </b>
  );

function Captcha({ view }: { view: RushView }) {
  const { code, keys, distorted } = view.captcha!;
  const [typed, setTyped] = useState('');
  // A new code (wrong one typed, or a reload) starts over.
  useEffect(() => setTyped(''), [code]);
  const key = (letter: string) => {
    const next = typed + letter;
    if (next.length < code.length) return setTyped(next);
    setTyped('');
    send({ type: 'ticket/captcha', text: next });
  };
  return (
    <Frame
      name="captcha"
      view={view}
      side={nightLeft(view) ?? view.phoneClock}
      actions={
        <div className="keys">
          {keys.map((letter) => (
            <button key={letter} onClick={() => key(letter)}>
              {letter}
            </button>
          ))}
        </div>
      }
    >
      <Ko t={S.captcha} className="headline" />
      <p className="code" data-testid="captcha" data-code={code} aria-label={code.split('').join(' ')}>
        {code.split('').map((letter, i) => (
          <span key={i} style={distorted ? { transform: `rotate(${tilt(letter, i)}deg) translateY(${tilt(letter, i + 2) / 6}px)` } : undefined}>
            {letter}
          </span>
        ))}
      </p>
      <div className="typed-row">
        <p className="typed" aria-live="polite">
          {code.split('').map((_, i) => (
            <span key={i}>{typed[i] ?? ''}</span>
          ))}
        </p>
        <button aria-label="Delete" onClick={() => setTyped((value) => value.slice(0, -1))}>
          ⌫
        </button>
      </div>
      <Slot>{view.notice && <Ko t={NOTICES[view.notice]} className="notice-text" />}</Slot>
    </Frame>
  );
}

// ---------- 5. sections and seats, and the night ----------

function sectionPrice(view: RushView, item: RushView['sections'][number]) {
  if (view.proxy) return item.canBuy ? "on Tess's card" : "not on Tess's card";
  const travel = item.cost - item.price;
  return `${item.price} + travel ${travel}${item.canBuy ? '' : ', not enough money'}`;
}

function Sections({ view }: { view: RushView }) {
  return (
    <Frame name="sections" view={view} side={view.phoneClock}>
      <Ko t={S.chooseSection} className="headline" />
      <Slot>{view.notice && <Ko t={NOTICES[view.notice]} className="notice-text" />}</Slot>
      <div className="sections thumb-zone">
        {view.sections.map((item) => (
          <button
            key={item.section}
            data-section={item.section}
            disabled={!item.canBuy}
            onClick={() => send({ type: 'ticket/section', section: item.section })}
          >
            <Ko t={sectionName(item.section)} />
            <span className="info">
              <Ko t={seatsLeft(item.seatsLeft!)} />
              <small>{sectionPrice(view, item)}</small>
            </span>
          </button>
        ))}
      </div>
    </Frame>
  );
}

function Grid({ view, idle }: { view: RushView; idle?: ReactNode }) {
  return (
    <>
      <div className="stage-label">
        <span lang="ko">{S.stage.ko}</span> <small>{S.stage.en}</small>
      </div>
      <div className="seats">
        {Array.from({ length: B.SEAT_GRID }, (_, seat) => {
          const free = view.grid?.[seat] === 'free';
          return (
            <button
              key={seat}
              className={free ? 'seat free' : 'seat'}
              disabled={!free}
              data-instant={SEAT_MS}
              style={view.grid ? undefined : { visibility: 'hidden' }}
              aria-label={`Seat ${seat + 1}, ${free ? 'open' : 'taken'}`}
              onClick={() => send({ type: 'ticket/pick', seat })}
            >
              <i>{free ? '' : '×'}</i>
            </button>
          );
        })}
        {!view.grid && <div className="seats-cover">{view.loading ? <Ko t={S.wait} /> : idle}</div>}
      </div>
      <p className="legend">
        <span className="key free" /> open <span className="key">×</span> taken
      </p>
    </>
  );
}

function SeatMap({ view }: { view: RushView }) {
  const section = view.section!;
  return (
    <Frame
      name="map"
      view={view}
      side={view.phoneClock}
      actions={
        <div className="row">
          <button onClick={() => send({ type: 'ticket/section', section: null })}>
            <Ko t={S.chooseSection} />
          </button>
          <button onClick={() => send({ type: 'ticket/refresh' })}>
            <Ko t={S.refresh} />
          </button>
        </div>
      }
    >
      <p className="map-title">
        <Ko t={S.chooseSeat} />
        <Ko t={sectionName(section)} />
      </p>
      <Slot>
        {view.notice && <Ko t={NOTICES[view.notice]} className="notice-text" />}
        {view.firstHit && <small className="hint">Tip: front rows go first. Back rows are safer.</small>}
      </Slot>
      <div className="thumb-zone">
        <Grid view={view} />
      </div>
    </Frame>
  );
}

function Night({ view }: { view: RushView }) {
  const section = view.section;
  return (
    <Frame
      name="night"
      view={view}
      side={nightLeft(view)}
      actions={
        <button className="refresh" disabled={!section} onClick={() => send({ type: 'ticket/refresh' })}>
          <Ko t={S.refresh} />
          {view.cooldownS > 0 && <i className="cooldown">{view.cooldownS.toFixed(1)} s</i>}
        </button>
      }
    >
      {/* One slot for both, so the whole map fits a small phone; Jo comes first. */}
      <Slot className="jo">
        {view.joSection ? (
          <button className="jo-banner" onClick={() => send({ type: 'ticket/jo-alert' })}>
            <Ko t={joBanner(view.joSection)} />
          </button>
        ) : (
          view.notice && <Ko t={NOTICES[view.notice]} className="notice-text" />
        )}
      </Slot>
      <div className="thumb-zone">
        <div className="tabs">
          {view.sections.map((item) => (
            <button
              key={item.section}
              data-section={item.section}
              aria-pressed={section === item.section}
              disabled={!item.canBuy}
              onClick={() => send({ type: 'ticket/section', section: item.section })}
            >
              <Ko t={sectionName(item.section)} />
              {!item.canBuy && <small>{view.proxy ? 'not for Tess' : 'no money'}</small>}
            </button>
          ))}
        </div>
        <Grid view={view} idle={<p>Pick a section to watch.</p>} />
      </div>
    </Frame>
  );
}

// ---------- 6. payment ----------

function Pay({ view }: { view: RushView }) {
  const pay = view.pay!;
  const limit = view.relaxed ? B.PAY_S.relaxed : B.PAY_S.normal;
  return (
    <Frame
      name="pay"
      view={view}
      actions={
        pay.verifying ? (
          <button className="primary" disabled>
            <Ko t={S.verifying} />
          </button>
        ) : (
          <>
            <button className="agree" aria-pressed={pay.agreed} onClick={() => send({ type: 'ticket/agree' })}>
              <b>{pay.agreed ? '☑' : '☐'}</b>
              <Ko t={S.agree} />
            </button>
            <button className="primary" disabled={!pay.canPay} onClick={() => send({ type: 'ticket/pay' })}>
              <Ko t={S.pay} />
            </button>
          </>
        )
      }
    >
      <div className="pay-clock">
        <Ko t={S.payLeft} />
        <b data-testid="pay-left">{Math.ceil(pay.secondsLeft)} s</b>
      </div>
      <div className="progress">
        <i style={{ transform: `scaleX(${Math.min(1, pay.secondsLeft / limit)})` }} />
      </div>
      <p className="card">
        <Ko t={sectionName(pay.section)} /> · row {pay.row}, seat {pay.seat}
        <br />
        <b>{view.proxy ? "Paid with Tess's card" : `${pay.cost} coins with travel`}</b>
      </p>
      <Slot>{view.notice && <Ko t={NOTICES[view.notice]} className="notice-text" />}</Slot>
      <Ko t={S.method} />
      {pay.saved ? (
        <p className="done">
          ✓ <span lang="ko">{S.card.ko}</span> <small>{S.card.en}, saved</small>
        </p>
      ) : (
        <div className="row methods">
          {(['card', 'bank'] as const).map((method) => (
            <button
              key={method}
              aria-pressed={pay.method === method}
              disabled={pay.verifying}
              onClick={() => send({ type: 'ticket/method', method })}
            >
              <Ko t={S[method]} />
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}

// ---------- Jo's tab ----------

function JoOffer({ view, save }: { view: RushView; save: SaveV2 }) {
  const report = rushReport(save)!;
  return (
    <Frame
      name="jo-offer"
      view={view}
      actions={
        <button className="primary" onClick={() => send({ type: 'ticket/jo-tab' })}>
          Use Jo's tab
        </button>
      }
    >
      <h2>Jo is still in</h2>
      {view.lost && <p>{happened(view.lost, report)}</p>}
      <div className="bubble">
        <small>Jo</small>
        <p>use my tab!! you can have it</p>
      </div>
      <p className="muted">Take a breath. The seats on her tab start going only when you tap.</p>
    </Frame>
  );
}

// ---------- 7. result ----------

function Result({ view, save }: { view: RushView; save: SaveV2 }) {
  const report = rushReport(save)!;
  const won = view.stage === 'won';
  const night = report.round === 'returns';
  const { reason, ownReason, win } = report;
  const week = save.at.week;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    noteTicket({
      week,
      result: won ? (report.proxy ? 'friend' : 'won') : reason === 'faked' ? 'faked' : 'lost',
      reason: reason ?? undefined,
      ownReason: ownReason ?? undefined,
      number: report.number ?? undefined,
      captchaS: report.captchaS ?? undefined,
      firstTapS: report.firstTapS ?? undefined,
      hitTaken: report.hitTaken,
      // What is on the screen, line by line, Korean and gloss included.
      text: (box.current?.innerText ?? '').split('\n').filter((line) => line.trim()),
    });
  }, [week, won]);

  const early = !night && report.seatsAtEntry === 0 && !report.joTabUsed && reason !== 'faked';
  const title = won ? S.done : reason === 'payment-timeout' ? S.payTimeout : S.soldOut;
  const tip = reason && tryNext(reason, report);
  // Jo's tab has its own numbers; a reason that ended both is told once, from your own.
  const final = report.tab && reason !== ownReason ? { ...report, ...report.tab } : report;
  return (
    <Frame
      name={view.stage}
      view={view}
      actions={
        <button className="primary" onClick={() => gameStore().getState().dispatch({ type: 'continue' })}>
          Continue
        </button>
      }
    >
      <div ref={box}>
        <Ko t={title} className="headline" />
        {won && !win && (
          <>
            <h2>You have a seat</h2>
            <p className="card">{earlierWin(report)}</p>
          </>
        )}
        {win && (
          <>
            <h2>{report.proxy ? 'You got Tess her seat!' : 'You got a seat!'}</h2>
            <p className="card">
              <Ko t={sectionName(win.section as Section)} /> · row {win.row}, seat {win.seat}
              <br />
              {win.queueNumber !== null && (
                <>
                  Queue number {win.queueNumber.toLocaleString('en-US')}
                  <br />
                </>
              )}
              {report.proxy ? "Paid with Tess's card. Your coins stay with you." : `${win.paid} coins paid, ticket and travel.`}
            </p>
            {/* Whether you will have the money by then is not known yet, so say what it takes. */}
            {report.proxy && !night && <p>Next week is the night round. You can join if you can afford a seat by then.</p>}
          </>
        )}
        {!won && reason && (
          <>
            <h2 data-reason={reason}>{early ? 'Sold out before your turn' : night ? 'No seat this tour' : 'Not this round'}</h2>
            <div className="card facts">
              {/* Jo's tab: what stopped your own machine comes first. */}
              {report.joTabUsed && ownReason && ownReason !== reason && <p>{happened(ownReason, report)}</p>}
              <p>{happened(reason, final)}</p>
              {report.joTabUsed && <p>Jo's tab was used.</p>}
              {report.crowd && <p>{report.crowd === 'busy' ? 'It was busier than usual.' : 'It was quieter than usual.'}</p>}
            </div>
            {tip && <p className="tip">Next time: {tip}</p>}
            <p>
              {night ? 'Concert night will be at home, with Jo on the phone.' : 'The night round is next week: canceled seats come back.'}{' '}
              Your coins stay with you.
            </p>
          </>
        )}
      </div>
    </Frame>
  );
}

export function Ticket({ save }: { save: SaveV2 }) {
  const rush = useGame((s) => s.save.rush);
  const over = rush?.stage === 'won' || rush?.stage === 'lost';
  const now = useNow(!over);
  const view = rushView(save, now);
  if (!view) return null;
  const key = `${save.at.week}.${view.stage}.${view.onJoTab}`;
  switch (view.stage) {
    case 'sit':
      return <Sit key={key} view={view} />;
    case 'prep':
      return <Prep key={key} view={view} />;
    case 'queue':
      return <Queue key={key} view={view} />;
    case 'captcha':
      return <Captcha key={key} view={view} />;
    case 'map':
      return view.section ? <SeatMap key={key} view={view} /> : <Sections key={key} view={view} />;
    case 'night':
      return <Night key={key} view={view} />;
    case 'pay':
      return <Pay key={key} view={view} />;
    case 'jo-offer':
      return <JoOffer key={key} view={view} save={save} />;
    default:
      return <Result key={key} view={view} save={save} />;
  }
}
