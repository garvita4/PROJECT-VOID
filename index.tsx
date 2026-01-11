
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

console.log("[VOID] Initializing Forensic Core...");

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Target container 'root' not found");
}

const root = ReactDOM.createRoot(rootElement);

// Render the application
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Remove the splash loader once the UI is ready
window.addEventListener('load', () => {
  const loader = document.getElementById('loading-state');
  if (loader) {
    loader.style.opacity = '0';
    loader.style.transition = 'opacity 0.5s ease';
    setTimeout(() => {
      loader.remove();
      console.log("[VOID] Splash Screen Dismissed.");
    }, 500);
  }
});

console.log("[VOID] Core Online.");
