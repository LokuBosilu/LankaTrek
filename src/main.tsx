import '@fontsource-variable/kumbh-sans';
import { createRoot } from 'react-dom/client';
import { Loading } from './loading/Loading';
import { openLoading } from './loading/control';
import { App } from './ui/App';
import './ui/style.css';

openLoading();
const words = document.getElementById('loading-words'); if (words) createRoot(words).render(<Loading />);
createRoot(document.getElementById('root')!).render(<App />);
