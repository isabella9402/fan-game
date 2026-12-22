// The pictures, if the art build has made them. Missing ones are drawn as flat shapes instead,
// so the page works before the art lands and picks it up on the next build.
const files = import.meta.glob('../assets/{area,chars,fonts}/*.{png,woff2}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const assetUrl = (path: string): string | undefined => files[`../assets/${path}`];

/** A request that never answers must not be waited for. */
const GIVE_UP_MS = 8000;

/** Null when there is no such picture, it fails twice, or it does not arrive in time. */
export function loadImage(path: string): Promise<HTMLImageElement | null> {
  const url = assetUrl(path);
  if (!url) return Promise.resolve(null);
  return new Promise((done) => {
    let image: HTMLImageElement;
    let tries = 0;
    const late = setTimeout(() => {
      image.onload = image.onerror = null;
      image.src = '';
      done(null);
    }, GIVE_UP_MS);
    const settle = (result: HTMLImageElement | null) => {
      clearTimeout(late);
      done(result);
    };
    const attempt = () => {
      tries++;
      image = new Image();
      image.onload = () => settle(image);
      image.onerror = () => (tries < 2 ? attempt() : settle(null));
      image.src = url;
    };
    attempt();
  });
}
