import { render } from 'preact';
import { ton } from './sound/audio';
import { installErrorLog } from './store/log';
import { App } from './ui/App';
import './styles.css';

// Doppeltipp-Zoom und Gummiband-Scrollen von Safari unterdrücken
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

installErrorLog();

// Ton startet erst nach der ersten Berührung (Vorgabe von Safari)
void ton.init();
const unlock = () => ton.unlock();
document.addEventListener('pointerdown', unlock, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') ton.unlock();
  else ton.pause();
});

render(<App />, document.getElementById('app')!);
