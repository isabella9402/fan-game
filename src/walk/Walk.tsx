// The walk test page: a canvas with the street and a thin HUD over it.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { VIEW_ART_PX } from '../render/camera';
import { askFont } from './font';
import { startWalk } from './game';
import { loadLang, saveLang, UI } from './strings';
import { loadView, saveView } from './zoom';

const query = new URLSearchParams(location.search);
const number = (name: string) => {
  const value = Number(query.get(name));
  return query.has(name) && Number.isFinite(value) && value > 0 ? value : undefined;
};

export function Walk() {
  const [lang, setLang] = useState(loadLang);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const bottom = useRef<HTMLElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const fps = useRef<HTMLDivElement>(null);
  const walk = useRef<ReturnType<typeof startWalk>>(null);
  const text = UI[lang];
  const keys = window.matchMedia('(pointer: fine)').matches;

  useEffect(() => {
    // A view asked in the address is for this visit only: nothing is written over the player's own.
    const asked = number('view');
    walk.current = startWalk(
      {
        stage: stage.current!,
        frame: frame.current!,
        canvas: canvas.current!,
        top: top.current!,
        hint: hint.current!,
        bottom: bottom.current!,
        bubble: bubble.current!,
        fps: fps.current,
      },
      {
        lang: loadLang(),
        view: asked ?? loadView() ?? VIEW_ART_PX,
        keep: asked ? undefined : saveView,
        crowd: number('crowd'),
        test: query.get('test') === '1',
      },
    );
    return () => walk.current?.dispose();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    askFont(lang);
    walk.current?.setLang(lang);
  }, [lang]);

  const other = () => {
    const next = lang === 'en' ? 'ko' : 'en';
    saveLang(next);
    setLang(next);
  };

  // A clicked button gives the keys back; one reached with Tab keeps them.
  const press = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail) e.currentTarget.blur();
    action();
  };

  return (
    <>
      <div className="stage" ref={stage}>
        <main className="frame" ref={frame}>
          <canvas ref={canvas} aria-label={text.title} />
          <header className="top" ref={top}>
            <div className="panel title">
              <span className="tag">{text.tag}</span>
              <h1>{text.title}</h1>
            </div>
            <p className="panel hint" ref={hint}>
              <span aria-hidden="true">★</span> {keys ? text.hintKeys : text.hint}
            </p>
            {query.get('fps') === '1' && <div className="fps" ref={fps} />}
          </header>
          <div className="bubble" ref={bubble} role="status" hidden>
            <span />
          </div>
          <footer className="bottom" ref={bottom}>
            <button onClick={press(() => walk.current?.restart())}>{text.back}</button>
            <button className="switch" onClick={press(other)} lang={lang === 'en' ? 'ko' : 'en'}>
              {text.other}
            </button>
          </footer>
        </main>
      </div>
      <div className="rotate">
        <p>{text.rotate}</p>
      </div>
    </>
  );
}
