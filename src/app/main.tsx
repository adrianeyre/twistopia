import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { Unsupported } from './Unsupported.tsx';
import { followAppearance } from '../stores/settings.ts';
import { findMissing } from './support.ts';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no root element');

const missing = findMissing();

// Before anything is drawn, so that a dark page never starts with a flash of white.
followAppearance();

createRoot(root).render(
  <StrictMode>{missing.length > 0 ? <Unsupported missing={missing} /> : <App />}</StrictMode>,
);
