import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { bgm } from './lib/audio';
import './styles.css';

// E2E(스텁) 모드에서만 오디오 상태를 검사할 수 있게 노출한다
if (import.meta.env.MODE === 'e2e') {
  (window as unknown as { __wiro: unknown }).__wiro = { bgm };
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
