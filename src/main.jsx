
// main.jsx: mounts the Gifted app into #root
import React from 'react';                                 // React itself
import { createRoot } from 'react-dom/client';             // the React 18 root API
import App from './App.jsx';                               // the whole app
import './styles.css';                                     // fonts, tokens and every screen's styles

const root = createRoot(document.getElementById('root'));  // attach React to the page's root element
root.render(<App />);                                      // draw the app (no StrictMode: canvases should mount once)
