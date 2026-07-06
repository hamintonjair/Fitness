import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register PWA service worker only if we are the top window (not inside an iframe)
// This avoids security blockages (Script error / DOMException) in sandboxed preview environments like AI Studio.
const isIframe = typeof window !== 'undefined' && window.self !== window.top;

if (!isIframe && 'serviceWorker' in navigator) {
  const updateSW = registerSW({
    onNeedRefresh() {
      if (confirm('Nueva versión disponible. ¿Deseas actualizar?')) {
        updateSW(true);
      }
    },
    onOfflineReady() {
      console.log('App lista para trabajar offline');
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
