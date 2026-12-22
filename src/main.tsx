import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { gameStore } from './store';
import './ui/styles.css';

// Seats keep going during a call or app switch: apply the time away as soon as the player is back.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) gameStore().getState().dispatch({ type: 'ticket/tick', at: Date.now() });
});
// Back/forward cache: the page returns without reloading, but leaving it gave up the place.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) gameStore().getState().newPage(Date.now());
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
