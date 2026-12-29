import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

let triggerSwUpdate: ((reloadPage?: boolean) => Promise<void>) | undefined;

triggerSwUpdate = registerSW({
  immediate: true,
  onNeedRefresh() {
    window.dispatchEvent(
      new CustomEvent('freetool:pwa-update', {
        detail: { applyUpdate: () => triggerSwUpdate?.(true) },
      })
    );
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent('freetool:pwa-offline-ready'));
  },
});

createRoot(document.getElementById('root')!).render(<App />);
