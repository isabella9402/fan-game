// Stage 3: the world with its HUD, and whatever lies over it. What is open comes from the save
// (screenOf); only the panels the player opens herself live here.
import { useEffect, useRef, useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { cardName, doorTile, guideOf, questsOf, screenOf } from '../engine/stage-view';
import type { Lang } from '../engine/text';
import type { TraderId } from '../engine/model';
import { Phone, unreadOf } from '../phone/Phone';
import { postVisible } from '../engine/stage';
import { stageStore, useStage } from '../stage-store';
import { askFont } from '../walk/font';
import { Album } from './Album';
import { Bag } from './Bag';
import { Clear } from './Clear';
import { Dialogue } from './Dialogue';
import { Bias, Language, Name } from './FirstRun';
import { loadLang, saveLang } from './prefs';
import { startScene } from './scene';
import { Icon } from './Sprite';
import { LANGUAGES, WORDS } from './strings';
import { TalkContext, useText } from './text';
import { AllSigns, Signs, SwapBar, TraderPanel } from './Swap';

/** How long the arrow to the target stays. */
const ARROW_MS = 5000;

type Panel = 'phone' | 'bag' | 'settings' | 'signs' | 'stop' | null;

export function Game() {
  const save = useStage((s) => s.save);
  const notice = useStage((s) => s.notice);
  const locked = useStage((s) => s.locked);
  const [lang, setLang] = useState(loadLang);
  const [panel, setPanel] = useState<Panel>(null);
  const [term, setTerm] = useState<string | null>(null);
  const [arrow, setArrow] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const view = screenOf(save, game);
  const roaming = view.kind === 'roam';
  const meet = view.kind === 'swap' ? view : null;
  const walking = !!lang && (roaming || (!!meet && !meet.at));
  const paused = !walking || !!panel || !!term || locked;

  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLElement>(null);
  const bottom = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof startScene>>(null);
  const still = useRef(paused);
  still.current = paused;

  useEffect(() => {
    scene.current = startScene(
      {
        stage: stage.current!,
        frame: frame.current!,
        canvas: canvas.current!,
        top: top.current!,
        bottom: bottom.current!,
        overlay: overlay.current!,
        fade: fade.current!,
      },
      { paused: () => still.current, test: new URLSearchParams(location.search).get('test') === '1' },
    );
    return () => scene.current?.dispose();
  }, []);

  // Marks over the map may be new: place them even while the world stands still.
  useEffect(() => {
    scene.current?.touched();
  });

  useEffect(() => {
    const shown = lang ?? 'en';
    document.documentElement.lang = shown;
    askFont(shown);
    // The first screen shows both names, each in its own font.
    if (!lang) askFont('ko');
  }, [lang]);

  useEffect(() => {
    if (!arrow) return;
    const timer = setTimeout(() => setArrow(0), ARROW_MS);
    return () => clearTimeout(timer);
  }, [arrow]);

  // A panel belongs to walking about: the story takes over from it.
  useEffect(() => {
    if (view.kind !== 'roam' && view.kind !== 'swap') setPanel(null);
    else if (view.kind === 'roam') setPanel((p) => (p === 'signs' || p === 'stop' ? null : p));
  }, [view.kind]);

  const choose = (next: Lang) => {
    saveLang(next);
    setLang(next);
  };
  const t = lang ?? 'en';
  const ui = (key: string) => game.pack.ui[key]![t];
  const openTerm = (id: string) => {
    setTerm(id);
    stageStore().getState().dispatch({ type: 'term', id });
  };

  const guide = roaming ? guideOf(save, game) : null;
  const door = guide?.door ? doorTile(save, game, guide.door) : null;
  const marks = [
    ...(guide?.here.map((id) => ({ anchor: `who=${id}`, mark: '!' })) ?? []),
    ...(guide?.offers.map((id) => ({ anchor: `who=${id}`, mark: '+' })) ?? []),
    ...(door ? [{ anchor: `tile=${door[0]},${door[1]}`, mark: '!' }] : []),
  ];
  const target = marks.find((m) => m.mark === '!') ?? marks[0];

  const unread = unreadOf(save);
  const toSend = game.pack.phone.posts.some((p) => p.account === 'me' && !save.seen.includes(p.id) && postVisible(save, game, p.id));
  const news = unread.feed || unread.chat || toSend;
  const hud = !!lang && (roaming || !!meet);
  const open = (next: Panel) => {
    (document.activeElement as HTMLElement | null)?.blur();
    setPanel(next);
  };
  const guideMe = () => {
    if (guide?.post) open('phone');
    else setArrow((n) => n + 1);
  };

  const talk = (who: TraderId) => {
    setPanel(null);
    // After the panel has let the world move again.
    still.current = false;
    scene.current?.walkTo(who);
  };

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') {
        if (term) setTerm(null);
        else if (panel) setPanel(null);
        else if (meet?.at) stageStore().getState().dispatch({ type: 'swap/leave' });
        else if (hud) setPanel('settings');
        return;
      }
      if (!hud || meet?.at) return;
      if (e.code === 'KeyP') setPanel((p) => (p === 'phone' ? null : 'phone'));
      if (e.code === 'KeyB') setPanel((p) => (p === 'bag' ? null : 'bag'));
      if (e.code === 'KeyM' && !panel) setArrow((n) => n + 1);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });

  const quests = questsOf(save, game);
  const inShop = save.at.area === 'town.shop';

  return (
    <TalkContext.Provider value={{ lang: t, term: openTerm }}>
      <div className="stage" ref={stage}>
        <main className="frame" ref={frame} data-kind={lang ? view.kind : 'language'} data-area={save.at.area}>
          <canvas ref={canvas} aria-label={t === 'ko' ? game.pack.stage.title.ko : game.pack.stage.title.en} />

          <div className="overlay" ref={overlay}>
            {hud && marks.map((m) => <span key={`${m.mark}${m.anchor}`} className={`anchor mark ${m.mark === '+' ? 'offer' : ''}`} data-anchor={m.anchor}><b>{m.mark}</b></span>)}
            {hud && !!arrow && target && (
              <span key={`arrow${arrow}`} className="anchor arrowmark" data-anchor={target.anchor} data-edge="1">
                <b />
              </span>
            )}
            {meet && !meet.at && <Signs talk={talk} />}
          </div>

          <header className="top" ref={top} style={{ visibility: hud ? 'visible' : 'hidden' }}>
            <div className="toprow">
              {meet ? (
                <SwapBar view={meet} signs={() => open('signs')} stop={() => open('stop')} />
              ) : (
                <button className="panel quests" onClick={guideMe} aria-label={ui('ui.map')} data-do="guide">
                  <Icon name="quest" />
                  <span>
                    {quests.length === 0 && <em>{ui('ui.stageclear')}</em>}
                    {quests.map((q) => (
                      <em key={q.id} className={q.kind}>
                        <QuestTitle text={q.title} />
                      </em>
                    ))}
                  </span>
                </button>
              )}
              <button className="gear" onClick={() => open('settings')} aria-label={ui('ui.settings')} data-do="settings">
                <span aria-hidden="true" />
              </button>
            </div>
            {inShop && !meet && (
              <div className="panel coins" data-screen="coins">
                <Icon name="coin" />
                {save.money}
              </div>
            )}
          </header>

          <footer className="bottom" ref={bottom} style={{ visibility: hud && !meet?.at ? 'visible' : 'hidden' }}>
            <button className="round" onClick={() => open('bag')} aria-label={`${ui('ui.bag')} · ${ui('ui.binder')}`} data-do="bag">
              <Icon name="bag" />
            </button>
            <button className={`round ${guide?.post && arrow ? 'aim' : ''}`} onClick={() => open('phone')} aria-label={ui('ui.phone')} data-do="phone">
              <Icon name="phone" />
              {news && <i className="dot" />}
            </button>
          </footer>

          {lang && view.kind === 'dialogue' && <Dialogue view={view} onTerm={openTerm} />}
          {lang && view.kind === 'name' && <Name />}
          {lang && view.kind === 'bias' && <Bias members={view.members} />}
          {lang && view.kind === 'album' && <Album view={view} />}
          {lang && view.kind === 'clear' && <Clear view={view} />}
          {lang && meet?.at && <TraderPanel key={meet.at.who} view={{ ...meet, at: meet.at }} />}
          {!lang && <Language pick={choose} />}

          {panel === 'phone' && <Phone close={() => setPanel(null)} />}
          {panel === 'bag' && <Bag close={() => setPanel(null)} />}
          {panel === 'signs' && meet && <AllSigns meet={save.challenge!} talk={talk} close={() => setPanel(null)} />}
          {panel === 'stop' && meet && (
            <Confirm
              text={WORDS[t].stopAsk}
              yes={WORDS[t].stop}
              no={ui('ui.cancel')}
              onYes={() => {
                setPanel(null);
                stageStore().getState().dispatch({ type: 'swap/stop' });
              }}
              onNo={() => setPanel(null)}
              extra={cardName(game, meet.target, t)}
            />
          )}
          {panel === 'settings' && <Settings lang={t} choose={choose} close={() => setPanel(null)} />}

          {term && (
            <div className="scrim" data-screen="term" onClick={() => setTerm(null)}>
              <div className="sheet card-def" onClick={(e) => e.stopPropagation()}>
                <h2>{game.pack.terms[term]!.word[t]}</h2>
                <p>{game.pack.terms[term]!.def[t]}</p>
                <button className="wide" onClick={() => setTerm(null)} data-do="close">
                  {ui('ui.close')}
                </button>
              </div>
            </div>
          )}

          {notice && dismissed !== notice && (
            <div className="notice" role="alert">
              <p>{WORDS[t][notice === 'write-failed' ? 'writeFailed' : notice]}</p>
              <button onClick={() => (locked ? location.reload() : setDismissed(notice))}>{locked ? WORDS[t].reload : ui('ui.close')}</button>
            </div>
          )}
          <div className="fade" ref={fade} />
        </main>
      </div>
      <div className="rotate">
        <p>{WORDS[t].rotate}</p>
      </div>
    </TalkContext.Provider>
  );
}

function QuestTitle({ text }: { text: Parameters<ReturnType<typeof useText>['plain']>[0] }) {
  const { plain } = useText();
  return <>{plain(text)}</>;
}

function Confirm(props: { text: string; yes: string; no: string; extra?: string; onYes: () => void; onNo: () => void }) {
  return (
    <div className="scrim" data-screen="confirm">
      <div className="sheet card-def">
        <p>{props.text}</p>
        {props.extra && <p className="goal">★ {props.extra}</p>}
        <div className="buttons">
          <button onClick={props.onNo} data-do="no">
            {props.no}
          </button>
          <button className="primary" onClick={props.onYes} data-do="yes">
            {props.yes}
          </button>
        </div>
      </div>
    </div>
  );
}

function Settings({ lang, choose, close }: { lang: Lang; choose: (lang: Lang) => void; close: () => void }) {
  const [asking, setAsking] = useState(false);
  const ui = (key: string) => game.pack.ui[key]![lang];
  if (asking)
    return (
      <Confirm
        text={WORDS[lang].restartAsk}
        yes={ui('ui.replay')}
        no={ui('ui.cancel')}
        onNo={() => setAsking(false)}
        onYes={() => {
          close();
          stageStore().getState().restart();
        }}
      />
    );
  return (
    <div className="scrim" data-screen="settings" onClick={close}>
      <div className="sheet card-def" onClick={(e) => e.stopPropagation()}>
        <h2>{ui('ui.settings')}</h2>
        <p>{ui('ui.language')}</p>
        <div className="buttons">
          {LANGUAGES.map(([code, label]) => (
            <button key={code} lang={code} aria-pressed={lang === code} data-lang={code} onClick={() => choose(code)}>
              {label}
            </button>
          ))}
        </div>
        <button className="wide" onClick={() => setAsking(true)} data-do="replay">
          {ui('ui.replay')}
        </button>
        <button className="wide primary" onClick={close} data-do="close">
          {ui('ui.close')}
        </button>
      </div>
    </div>
  );
}
