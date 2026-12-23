// Before the story: the language, then the name and the bias the story asks for.
import { useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { NAME_MAX } from '../engine/balance';
import type { Pack } from '../engine/content';

type Member = Pack['stage']['members'][number];
import type { Lang } from '../engine/text';
import { Card } from './Sprite';
import { LANGUAGES } from './strings';
import { useText } from './text';

export function Language({ pick }: { pick: (lang: Lang) => void }) {
  return (
    <div className="sheet full center" data-screen="language">
      <h1>
        <span lang="en">{game.pack.ui['ui.language']!.en}</span> · <span lang="ko">{game.pack.ui['ui.language']!.ko}</span>
      </h1>
      {LANGUAGES.map(([lang, label]) => (
        <button key={lang} lang={lang} className="wide big" data-lang={lang} onClick={() => pick(lang)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Name() {
  const { ui, dispatch } = useText();
  const [name, setName] = useState('');
  return (
    // High on the screen, so that the keyboard never comes over the box.
    <form
      className="sheet full name"
      data-screen="name"
      onSubmit={(e) => {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
        dispatch({ type: 'name', name });
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={NAME_MAX}
        placeholder={ui('ui.name.placeholder')}
        aria-label={ui('ui.name.placeholder')}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
      />
      <button type="submit" className="wide primary" disabled={!name.trim()}>
        {ui('ui.name.ok')}
      </button>
    </form>
  );
}

export function Bias({ members }: { members: Member[] }) {
  const { lang, ui, plain, dispatch } = useText();
  const [chosen, setChosen] = useState<Member['id'] | null>(null);
  /** The first thing said about him, the same line the story says next. */
  const lineOf = (m: Member) => {
    const first = game.scenes.get(m.pick)?.lines[0];
    return first && 'text' in first ? plain(first.text, { bias: m.name[lang] }) : '';
  };
  return (
    <div className="sheet full bias" data-screen="bias">
      <h1>{ui('ui.bias.title')}</h1>
      <div className="members">
        {members.map((m) => (
          <button key={m.id} className="member" data-member={m.id} aria-pressed={chosen === m.id} onClick={() => setChosen(m.id)}>
            <Card id={`card.${m.id}.std`} width={46} />
            <span className="about">
              <b>{m.name[lang]}</b>
              <small>{lineOf(m).replace(`${m.name[lang]}. `, '')}</small>
            </span>
          </button>
        ))}
      </div>
      <button className="wide primary" disabled={!chosen} onClick={() => chosen && dispatch({ type: 'bias', bias: chosen })}>
        {ui('ui.bias.ok')}
      </button>
    </div>
  );
}
