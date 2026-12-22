// DEBUG STUB, to be rebuilt by the UI: the raw rush view and one button per action.
import { useEffect, useState } from 'react';
import { rushReport, rushView } from '../../engine/step';
import type { SaveV1, TicketAction } from '../../engine/types';
import { useGame } from '../../store';
import { usePrefs } from '../../ui/prefs';

type Button = [label: string, action: TicketAction];

export function Ticket({ save }: { save: SaveV1 }) {
  const dispatch = useGame((s) => s.dispatch);
  const relaxed = usePrefs((p) => p.relaxed);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      const at = Date.now();
      dispatch({ type: 'ticket/tick', at });
      setNow(at);
    }, 100);
    return () => clearInterval(id);
  }, [dispatch]);

  const view = rushView(save, now);
  if (!view) return null;
  const at = now;
  const firstFree = view.grid?.indexOf('free') ?? -1;
  const buttons: Button[] = [];
  const add = (label: string, action: TicketAction) => buttons.push([label, action]);
  if (view.stage === 'sit') add('sit down', { type: 'ticket/sit', at, relaxed });
  if (view.stage === 'prep') {
    if (!view.loggedIn) add('log in', { type: 'ticket/login', at });
    add('save card', { type: 'ticket/method', at, method: 'card' });
    add('save bank transfer', { type: 'ticket/method', at, method: 'bank' });
    add('server clock', { type: 'ticket/clock', at });
    add('book', { type: 'ticket/book', at });
    add('refresh', { type: 'ticket/refresh', at });
  }
  if (view.stage === 'queue') add('refresh (loses place)', { type: 'ticket/refresh', at });
  if (view.captcha) add(`type ${view.captcha.code}`, { type: 'ticket/captcha', at, text: view.captcha.code });
  if (view.stage === 'map' || view.stage === 'night') {
    for (const s of view.sections) {
      if (s.canBuy) add(`section ${s.section}`, { type: 'ticket/section', at, section: s.section });
    }
    if (view.stage === 'map') add('back to sections', { type: 'ticket/section', at, section: null });
    add('refresh', { type: 'ticket/refresh', at });
    if (firstFree >= 0) add(`tap seat ${firstFree}`, { type: 'ticket/pick', at, seat: firstFree });
    if (view.joSection) add(`Jo: ${view.joSection}!`, { type: 'ticket/jo-alert', at });
  }
  if (view.pay) {
    add('card', { type: 'ticket/method', at, method: 'card' });
    add('bank transfer', { type: 'ticket/method', at, method: 'bank' });
    add('agree to all', { type: 'ticket/agree', at });
    add('pay', { type: 'ticket/pay', at });
  }
  if (view.stage === 'jo-offer') add("use Jo's tab", { type: 'ticket/jo-tab', at });
  const over = view.stage === 'won' || view.stage === 'lost';
  if (!over) add('fake a miss', { type: 'ticket/fakeLose', at });

  return (
    <div className="screen">
      <h2>Rush: {view.stage}</h2>
      {buttons.map(([label, action]) => (
        // The time of the tap, not of the last redraw.
        <button key={label} onClick={() => dispatch({ ...action, at: Date.now() })}>
          {label}
        </button>
      ))}
      {over && (
        <button className="primary" onClick={() => dispatch({ type: 'continue' })}>
          Continue
        </button>
      )}
      <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap', overflow: 'auto' }}>
        {JSON.stringify(over ? rushReport(save) : view, null, 1)}
      </pre>
    </div>
  );
}
