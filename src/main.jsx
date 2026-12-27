// Starts the app.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AccountProvider } from './hooks/useAccount.jsx';
import './styles/index.css';

createRoot(document.getElementById('app')).render(
  <StrictMode>
    <HashRouter>
      <AccountProvider>
        <App />
      </AccountProvider>
    </HashRouter>
  </StrictMode>,
);
