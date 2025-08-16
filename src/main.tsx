import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { AuthProvider } from './auth/AuthProvider';

// Register the service worker if available. This registration is
// required by the PWA specification and uses the canonical path
// `/imageframes/sw.js` as described in §7.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/imageframes/sw.js').catch((err) => {
    console.error('SW registration failed:', err);
  });
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {/* Provide authentication context to the entire app */}
    <AuthProvider>
      <BrowserRouter basename="/imageframes">
        <App />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);