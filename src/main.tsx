import { createRoot } from 'react-dom/client';
import { App } from './App';
import type { Graph } from './routing';
import 'leaflet/dist/leaflet.css';
import './style.css';

fetch('/graph.json')
  .then((response) => response.json())
  .then((graph: Graph) => {
    createRoot(document.getElementById('root')!).render(<App graph={graph} />);
  });
