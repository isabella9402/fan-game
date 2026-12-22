// mulberry32: the state is one 32-bit number so it can live in the save.
export function nextRandom(state: number): [value: number, state: number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** A separate, repeatable random source for each thing a session fixes (seats, codes, ...). */
export function stream(seed: number, tag: string): () => number {
  let state = seed >>> 0;
  for (let i = 0; i < tag.length; i++) state = Math.imul(state ^ tag.charCodeAt(i), 16777619) >>> 0;
  return () => {
    const [value, next] = nextRandom(state);
    state = next;
    return value;
  };
}

/** Picks `count` different items in random order. */
export function sample<T>(items: readonly T[], count: number, state: number): [T[], number] {
  const pool = [...items];
  const out: T[] = [];
  let rng = state;
  while (out.length < count && pool.length > 0) {
    const [r, next] = nextRandom(rng);
    rng = next;
    out.push(...pool.splice(Math.floor(r * pool.length), 1));
  }
  return [out, rng];
}
