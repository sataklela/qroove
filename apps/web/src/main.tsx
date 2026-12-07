import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AppRoutes } from './routes';
import { installLongPressNames } from './shared/names';
import { isApp, isTv, listenForAppLinks, setUpTv } from './shared/native';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import '@fontsource-variable/atkinson-hyperlegible-mono/index.css';
import './shared/styles/tokens.css';
import './shared/styles/base.css';
import './shared/styles/astryx.css';

const theme = localStorage.getItem('qroove:theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// Inside the Android app (ADR 0029): app-only styling hooks and links that open the app.
if (isApp()) document.documentElement.dataset.app = 'android';
void listenForAppLinks().catch(() => undefined);
// Android TV / projector (or ?tv=1): 10-foot layout and remote-control navigation.
if (isTv()) void setUpTv().catch(() => undefined);
installLongPressNames();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </StrictMode>,
);
