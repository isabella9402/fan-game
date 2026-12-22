// The pictures, if the art build has made them. Missing ones are drawn as flat shapes instead,
// so the page works before the art lands and picks it up on the next build.
const files = import.meta.glob('../assets/{area,chars,fonts}/*.{png,woff2}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const assetUrl = (path: string): string | undefined => files[`../assets/${path}`];

/** Null when there is no such picture, or it cannot be loaded even on a second try. */
export function loadImage(path: string): Promise<HTMLImageElement | null> {
  const url = assetUrl(path);
  if (!url) return Promise.resolve(null);
  const attempt = () =>
    new Promise<HTMLImageElement | null>((done) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => done(null);
      image.src = url;
    });
  return attempt().then((image) => image ?? attempt());
}
