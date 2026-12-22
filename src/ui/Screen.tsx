import { useEffect, useRef, type ReactNode } from 'react';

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
