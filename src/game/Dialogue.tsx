// The box at the bottom: who speaks, three lines at most. A tap shows the whole box, the next tap
// goes on; holding goes on until a choice. Choices are buttons in the lower half.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { screenOf, speakerName } from '../engine/stage-view';
import type { Part } from '../engine/text';
import { stageStore } from '../stage-store';
import { useText } from './text';

const LINES = 3;
const CHAR_MS = 18;
const HOLD_MS = 450;
const SKIP_MS = 140;

type View = Extract<ReturnType<typeof screenOf>, { kind: 'dialogue' }>;

/** The line cut at its spaces, each piece keeping the glossary word it belongs to. */
function words(parts: Part[]) {
  return parts.flatMap((part) => (part.text.match(/\S+\s*|\s+/g) ?? []).map((text) => ({ text, term: part.term })));
}

export function Dialogue({ view, onTerm }: { view: View; onTerm: (id: string) => void }) {
  const { lang, save, parts, rich, ui, dispatch } = useText();
  const line = view.text ? words(parts(view.text)) : [];
  const key = `${view.scene}.${view.line}.${view.text?.[lang]}`;
  const box = useRef<HTMLParagraphElement>(null);
  /** Index of the first word of each page; null until the line has been measured. */
  const [pages, setPages] = useState<number[] | null>(null);
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const [measured, setMeasured] = useState('');
  const fonts = useFontsIn();

  if (measured !== `${key}.${fonts}`) {
    setMeasured(`${key}.${fonts}`);
    setPages(null);
    setPage(0);
    setShown(0);
  }

  useLayoutEffect(() => {
    if (pages || !box.current) return;
    const starts: number[] = [];
    let top = -1;
    let lines = 0;
    [...box.current.querySelectorAll<HTMLElement>('[data-word]')].forEach((el, i) => {
      const at = el.getClientRects()[0]?.top ?? top;
      if (at <= top + 4) return;
      top = at;
      if (lines++ % LINES === 0) starts.push(i);
    });
    setPages(starts.length ? starts : [0]);
  }, [pages, measured]);

  const from = pages?.[page] ?? 0;
  const to = pages?.[page + 1] ?? line.length;
  const length = line.slice(from, to).reduce((n, w) => n + w.text.length, 0);
  const whole = !!pages && shown >= length;

  useEffect(() => {
    if (!pages || whole) return;
    const timer = setInterval(() => setShown((n) => n + 1), CHAR_MS);
    return () => clearInterval(timer);
  }, [pages, page, whole, measured]);

  const advance = () => {
    if (view.choices) return;
    if (!whole) setShown(length);
    else if (pages && page + 1 < pages.length) {
      setPage(page + 1);
      setShown(0);
    } else dispatch({ type: 'next' });
  };

  const latest = useRef(advance);
  latest.current = advance;
  const skip = useRef<{ wait?: ReturnType<typeof setTimeout>; every?: ReturnType<typeof setInterval>; used?: boolean }>({});
  const release = () => {
    clearTimeout(skip.current.wait);
    clearInterval(skip.current.every);
  };
  const press = () => {
    release();
    skip.current.used = false;
    skip.current.wait = setTimeout(() => {
      skip.current.used = true;
      // Each step skips the typing; a choice stops it, having no 'next'.
      skip.current.every = setInterval(() => stageStore().getState().dispatch({ type: 'next' }), SKIP_MS);
    }, HOLD_MS);
  };
  useEffect(() => release, []);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) || (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement))) {
        e.preventDefault();
        latest.current();
      }
      const n = Number(e.key);
      const choice = view.choices?.[n - 1];
      if (choice?.enabled) dispatch({ type: 'choose', choice: choice.id });
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });

  const name = speakerName(save, game, view.who);
  let left = whole ? Infinity : shown;
  return (
    <div
      className="talk"
      data-screen="dialogue"
      data-line={`${view.scene}.${view.line}`}
      onPointerDown={view.choices ? undefined : press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onClick={() => !skip.current.used && advance()}
    >
      {view.choices ? (
        <div className="choices">
          {view.choices.map((c) => (
            <button key={c.id} className="wide" disabled={!c.enabled} data-choice={c.id} onClick={() => dispatch({ type: 'choose', choice: c.id })}>
              {rich(c.text)}
            </button>
          ))}
        </div>
      ) : (
        <div className={`box ${view.who === 'narr' ? 'narr' : ''}`}>
          {name && <span className="who">{name[lang]}</span>}
          <p ref={box} className="line" data-whole={whole || undefined}>
            {line.map((w, i) => {
              if (pages && (i < from || i >= to)) return null;
              // Not yet typed: in place, so nothing moves, but unseen.
              const seen = pages ? Math.max(0, Math.min(w.text.length, left)) : 0;
              left -= w.text.length;
              const inner = (
                <>
                  {w.text.slice(0, seen)}
                  <span className="unseen">{w.text.slice(seen)}</span>
                </>
              );
              return w.term ? (
                <span
                  key={i}
                  data-word
                  className="term"
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTerm(w.term!);
                  }}
                >
                  {inner}
                </span>
              ) : (
                <span key={i} data-word>
                  {inner}
                </span>
              );
            })}
          </p>
          <span className="more" aria-label={ui('ui.continue')}>
            {whole ? '▼' : ''}
          </span>
        </div>
      )}
    </div>
  );
}

/** Changes when a font arrives, so that lines are measured again in it. */
function useFontsIn() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const more = () => setN((v) => v + 1);
    document.fonts.addEventListener('loadingdone', more);
    // ko-font goes on the root a moment after the file is in.
    const watch = new MutationObserver(more);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang'] });
    return () => {
      document.fonts.removeEventListener('loadingdone', more);
      watch.disconnect();
    };
  }, []);
  return n;
}
