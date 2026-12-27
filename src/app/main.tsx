import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { Unsupported } from './Unsupported.tsx';
import { findMissing } from './support.ts';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no root element');

const missing = findMissing();

createRoot(root).render(
  <StrictMode>{missing.length > 0 ? <Unsupported missing={missing} /> : <App />}</StrictMode>,
);
