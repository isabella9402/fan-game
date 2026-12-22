// walk.html: its own entry, with no store and no save.
import { createRoot } from 'react-dom/client';
import { askFont } from './font';
import { Walk } from './Walk';
import './walk.css';

// Fetched ahead, so that the first bubble is already in its font.
askFont('en');

createRoot(document.getElementById('root')!).render(<Walk />);
