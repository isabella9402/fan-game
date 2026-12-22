// The fan's phone: picks the screen from the save and holds the few bits of UI-only state.
import { useEffect, useState } from 'react';
import { Chat } from './apps/Chat';
import { End } from './apps/End';
import { Live } from './apps/Live';
import { News } from './apps/News';
import { Confirm, Settings, Stats } from './apps/Panels';
import { Plan } from './apps/Plan';
import { Recap } from './apps/Recap';
import { Title } from './apps/Title';
import { Ticket } from './minigames/ticket/Ticket';
import { gameStore, useGame, type Notice } from './store';
import type { SaveV1 } from './engine/types';
import { unlockAudio } from './ui/audio';
import { Fps } from './ui/Fps';
import { addWeekTime, startRun } from './ui/prefs';
import { StatusBar } from './ui/StatusBar';

const NOTICES: Record<Exclude<Notice, null>, string> = {
  corrupt: 'Your old save could not be read. A copy was kept and this is a new game.',
  newer: 'This save is from a newer version. Reload to get it; nothing will be overwritten.',
  stale: 'The game is open in another tab. Reload to continue.',
  'write-failed': 'Progress cannot be saved on this browser. Keep this page open.',
};

const showFps = new URLSearchParams(location.search).get('fps') === '1';

/** Seats keep going while the page is shut, so a live sale skips the title screen. */
const saleIsLive = () => {
  const { at, rush } = gameStore().getState().save;
  return at.phase === 'milestone' && !!rush && ['queue', 'map', 'code'].includes(rush.stage);
};

/** Visible seconds on game screens, filed under the current week. */
function useWeekTimer(running: boolean) {
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const flush = () => {
      const now = performance.now();
      if (!document.hidden) addWeekTime(gameStore().getState().save.at.week, (now - last) / 1000);
      last = now;
    };
    const id = setInterval(flush, 500);
    // Time away is not play time.
    const back = () => (last = performance.now());
    document.addEventListener('visibilitychange', back);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', back);
    };
  }, [running]);
}

function Game({ save, onNew, onStats }: { save: SaveV1; onNew: () => void; onStats: () => void }) {
  const { phase, ref, week } = save.at;
  if (phase === 'milestone') return ref === 'end' ? <End save={save} onNew={onNew} onStats={onStats} /> : <Ticket save={save} />;
  const View = { news: News, plan: Plan, live: Live, chat: Chat, recap: Recap }[phase];
  // A new key per story, so each one starts scrolled to the top.
  return <View key={`${week}.${phase}.${ref}`} save={save} />;
}

export function App() {
  const save = useGame((s) => s.save);
  const notice = useGame((s) => s.notice);
  const newGame = useGame((s) => s.newGame);
  const [playing, setPlaying] = useState(saleIsLive);
  const [panel, setPanel] = useState<'settings' | 'stats' | 'confirm' | null>(null);
  const ended = save.at.ref === 'end';
  const inRush = save.at.phase === 'milestone' && !ended;
  useWeekTimer(playing && !ended && !panel);

  const resume = () => {
    unlockAudio();
    setPlaying(true);
  };
  const fresh = () => {
    newGame();
    startRun();
    setPanel(null);
    resume();
  };
  const close = () => setPanel(null);

  return (
    <div className="shell">
      <main className="phone">
        {notice && (
          <p className="alert notice" role="alert">
            {NOTICES[notice]}
          </p>
        )}
        {playing && <StatusBar save={save} onMenu={inRush ? undefined : () => setPanel('settings')} />}
        {playing ? (
          <Game save={save} onNew={fresh} onStats={() => setPanel('stats')} />
        ) : (
          <Title
            hasSave={save.savedAt > 0}
            onContinue={resume}
            onStart={() => {
              startRun();
              resume();
            }}
            onNew={() => setPanel('confirm')}
            onSettings={() => setPanel('settings')}
            onStats={() => setPanel('stats')}
          />
        )}
        {panel && (
          <div className="overlay">
            {panel === 'settings' && (
              <Settings
                onClose={close}
                onStats={playing ? () => setPanel('stats') : undefined}
                onTitle={
                  playing
                    ? () => {
                        close();
                        setPlaying(false);
                      }
                    : undefined
                }
              />
            )}
            {panel === 'stats' && <Stats onClose={close} />}
            {panel === 'confirm' && <Confirm onYes={fresh} onNo={close} />}
          </div>
        )}
      </main>
      {showFps && <Fps />}
    </div>
  );
}
