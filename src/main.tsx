import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { gameStore } from './store';

// A call or app switch during the seat map replays it instead of losing the seats.
document.addEventListener('visibilitychange', (event) => {
  if (document.hidden) gameStore().getState().dispatch({ type: 'ticket/interrupt', at: event.timeStamp });
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
