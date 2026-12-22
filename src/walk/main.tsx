// walk.html: its own entry, with no store and no save.
import { createRoot } from 'react-dom/client';
import { assetUrl } from '../render/assets';
import { Walk } from './Walk';
import './walk.css';

// The pixel font, when the art build has cut it; until then, and for letters outside the cut, the
// phone's own font shows.
const font = assetUrl('fonts/galmuri11-walk.woff2');
if (font) {
  const face = new FontFace('WalkPixel', `url("${font}")`);
  document.fonts.add(face);
  void face.load().catch(() => {});
}

createRoot(document.getElementById('root')!).render(<Walk />);
