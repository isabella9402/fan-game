// Game text: variables filled in by the rules, glossary words tappable.
import type { Part } from '../engine/text';

export function Rich({ parts, onTerm }: { parts: Part[]; onTerm: (id: string) => void }) {
  return (
    <>
      {parts.map((part, i) =>
        part.term ? (
          // A span, not a button: it has to break across lines like any word.
          <span
            key={i}
            className="term"
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onTerm(part.term!);
            }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
