import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ValidationLookup } from './validation-lookup';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <p className="eyebrow">UFMT · Protótipo de pesquisa</p>
      <h1>JADE-MT</h1>
      {['127.0.0.1', 'localhost'].includes(window.location.hostname) ? (
        <ValidationLookup />
      ) : (
        <p>A consulta está disponível apenas no ambiente local autorizado.</p>
      )}
    </main>
  </StrictMode>,
);
