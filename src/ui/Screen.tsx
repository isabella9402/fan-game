import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Scrolling content on top, buttons pinned under the thumb. */
export function Screen({
  name,
  children,
  actions,
  follow,
}: {
  name: string;
  children: ReactNode;
  actions?: ReactNode;
  /** When this changes, scroll to the newest line. */
  follow?: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (follow !== undefined && body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [follow]);
  return (
    <section className="screen" data-screen={name}>
      <div className="body" ref={body}>
        {children}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </section>
  );
}

/** False for a moment after mounting, so a double tap cannot spill into the next screen. */
export function useReady(ms: number) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return ready;
}
