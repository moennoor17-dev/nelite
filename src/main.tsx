import { createRoot } from 'react-dom/client';
import { initPWA } from './lib/pwa';
import App from './App.tsx';
import './index.css';

initPWA();

createRoot(document.getElementById('root')!).render(<App />);
