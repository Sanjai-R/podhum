import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installDevMockIfNeeded } from '../dev/install';
import '../styles/global.css';
import { App } from './App';

async function start() {
  await installDevMockIfNeeded();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
