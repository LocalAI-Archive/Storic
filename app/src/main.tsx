import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { API_BASE_URL } from './api/client';
import { PdfPreview } from './components/PdfPreview';

function standalonePreview() {
  const raw = new URLSearchParams(location.hash.slice(1)).get('preview');
  if (!raw) return null;
  const url = URL.parse(raw);
  if (!url || !(
    (url.origin === new URL(API_BASE_URL).origin && /^\/api\/documents\/[\w-]+\/file$/.test(url.pathname)) ||
    (url.protocol === 'blob:' && url.origin === location.origin)
  )) return <p>Invalid document link.</p>;
  const page = Number(new URLSearchParams(url.hash.slice(1)).get('page')) || 1;
  url.hash = '';
  return <main className="h-screen"><PdfPreview url={url.href} page={page} /></main>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {standalonePreview() ?? <App />}
  </StrictMode>
);
