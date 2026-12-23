// The words of the game in the player's language.
import { createContext, useContext } from 'react';
import { STAGE3 as game } from '../content/stage';
import { say } from '../engine/stage-view';
import type { Lang, Part, Text } from '../engine/text';
import { stageStore, useStage } from '../stage-store';
import { Rich } from './Rich';

export interface Talk {
  lang: Lang;
  /** Opens the definition of a marked word. */
  term: (id: string) => void;
}
export const TalkContext = createContext<Talk>({ lang: 'en', term: () => {} });

export function useText() {
  const { lang, term } = useContext(TalkContext);
  const save = useStage((s) => s.save);
  const parts = (text: Text, vars?: Record<string, string>): Part[] => say(save, game, text, lang, vars);
  return {
    lang,
    save,
    parts,
    /** A line with its glossary words marked and tappable. */
    rich: (text: Text, vars?: Record<string, string>) => <Rich parts={parts(text, vars)} onTerm={term} />,
    /** The same line as plain words, for labels and buttons. */
    plain: (text: Text, vars?: Record<string, string>) =>
      parts(text, vars)
        .map((p) => p.text)
        .join(''),
    ui: (key: string, vars?: Record<string, string>) =>
      say(save, game, game.pack.ui[key]!, lang, vars)
        .map((p) => p.text)
        .join(''),
    dispatch: stageStore().getState().dispatch,
  };
}
