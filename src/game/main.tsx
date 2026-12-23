import { createRoot } from 'react-dom/client';
import { askFont } from '../walk/font';
import { Game } from './Game';
import './game.css';

// Fetched ahead, so that the first words are already in their font.
askFont('en');

createRoot(document.getElementById('root')!).render(<Game />);
