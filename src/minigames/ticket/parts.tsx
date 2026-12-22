import type { ReactNode } from 'react';
import type { AppText } from './strings';

/** Korean as fans see it, with the English gloss right under it. */
export function Ko({ t, className }: { t: AppText; className?: string }) {
  return (
    <span className={className ? `ko ${className}` : 'ko'}>
      <span lang="ko">{t.ko}</span>
      {t.en && <small>{t.en}</small>}
    </span>
  );
}

/** A slot of fixed height, so a message never pushes a seat out from under the thumb. */
export function Slot({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`notice-slot ${className}`} role="status">
      {children}
    </div>
  );
}
