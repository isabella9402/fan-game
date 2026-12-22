// walk.html: its own entry, with no store and no save.
import { createRoot } from 'react-dom/client';
import { Walk } from './Walk';
import './walk.css';

// Fetched ahead, so that the first bubble is already in its font.
for (const font of ['16px WalkText', '24px WalkKo']) void document.fonts.load(font, 'a가1').catch(() => {});

createRoot(document.getElementById('root')!).render(<Walk />);
