import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Pages like /u/name sit one folder deeper, so tie relative image links to the site root.
const base = document.createElement('base');
base.href = new URL(/* @vite-ignore */ '..', import.meta.url).href;
document.head.prepend(base);

// The textbook images are not in git (copyright), so a public copy of the site may lack them.
document.addEventListener(
  'error',
  (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement && el.src.includes('/books/')) el.style.visibility = 'hidden';
  },
  true
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
