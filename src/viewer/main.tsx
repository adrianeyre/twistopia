import { createRoot } from 'react-dom/client';
import '../app/styles.css';
import { Viewer } from './Viewer.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no root element');
createRoot(root).render(<Viewer />);
