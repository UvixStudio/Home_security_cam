import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// The app starts underneath; keep the splash long enough to be seen.
const SPLASH_MS = 1500;
const splash = document.querySelector('.splash');
const dismiss = () => {
  splash.style.opacity = '0';
  setTimeout(() => splash.remove(), 300);
};
// Opening the address with ?splash keeps it on screen until tapped, to look at the design.
if (new URLSearchParams(location.search).has('splash')) splash.onclick = dismiss;
else setTimeout(dismiss, Math.max(0, SPLASH_MS - performance.now()));
