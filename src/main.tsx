import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { RhAuthProvider } from '@ulabase/kit-react';
import { App } from './App';
import { consentsOnError } from './consents-signal';
import { environment } from './environments/environment';
import './styles.css';
import { renamed, since } from './episode';

// the studio's teal from episode 2, when the app stops being the plain starter
document.documentElement.classList.toggle('yoga', since(2));
document.title = renamed ? 'Yoga Studio' : document.title;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RhAuthProvider config={{ apiBaseUrl: environment.apiUrl, onError: consentsOnError }}>
        <App />
      </RhAuthProvider>
    </BrowserRouter>
  </StrictMode>
);
