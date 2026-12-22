// ?fps=1: current fps and 5th percentile over 10 s (quality bar line 5).
import { useEffect, useRef } from 'react';

export function Fps() {
  const out = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frames: { at: number; ms: number }[] = [];
    let last = performance.now();
    let shown = last;
    let raf = 0;
    const loop = (now: number) => {
      if (now > last) frames.push({ at: now, ms: now - last });
      last = now;
      while (frames.length && now - frames[0]!.at > 10_000) frames.shift();
      if (now - shown > 500 && out.current) {
        shown = now;
        const current = frames.filter((f) => now - f.at <= 1000).length;
        // Slowest 5% of frames: sort the frame times, take the 95th.
        const times = frames.map((f) => f.ms).sort((a, b) => a - b);
        const p95 = times[Math.floor(times.length * 0.95)] ?? 0;
        out.current.textContent = `fps ${current} · p5 ${p95 ? Math.round(1000 / p95) : '-'}`;
      }
      raf = requestAnimationFrame(loop);
    };
    // A hidden tab stops frames; that gap is not jank.
    const reset = () => (last = performance.now());
    document.addEventListener('visibilitychange', reset);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', reset);
    };
  }, []);
  return <div className="fps" ref={out} />;
}
