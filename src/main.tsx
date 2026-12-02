import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { LogProvider } from './log/LogContext';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LogProvider>
      <App />
    </LogProvider>
  </StrictMode>,
);
