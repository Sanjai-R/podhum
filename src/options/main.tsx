import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installDevMockIfNeeded } from '../dev/install';
import { startThemeSync } from '../shared/theme';
import '../styles/global.css';
import { Settings } from './Settings';

async function start() {
  await installDevMockIfNeeded();
  startThemeSync();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Settings />
    </StrictMode>,
  );
}

void start();
