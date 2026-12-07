import { useEffect } from 'react';
import { canvas, circleMarker, layerGroup, polyline } from 'leaflet';
import { useMap } from 'react-leaflet';
import type { Graph } from './routing';

export function GraphOverlay({ graph }: { graph: Graph }) {
  const map = useMap();

  useEffect(() => {
    const renderer = canvas();
    const segments: Graph['positions'][] = [];
    graph.positions.forEach((position, node) => {
      for (let edge = graph.offsets[node]; edge < graph.offsets[node + 1]; edge++) {
        const neighbor = graph.to[edge];
        if (node < neighbor) segments.push([position, graph.positions[neighbor]]);
      }
    });
    const layer = layerGroup([
      polyline(segments, { renderer, color: '#145cc2', weight: 1.5, opacity: 0.8, interactive: false }),
    ]);
    const stations = new Set(graph.stations.map((station) => station[3]));
    graph.positions.forEach((position, node) => {
      circleMarker(position, {
        renderer, radius: stations.has(node) ? 3 : 2, weight: 1, color: '#145cc2',
        fillColor: stations.has(node) ? '#145cc2' : 'white', fillOpacity: 1, interactive: false,
      }).addTo(layer);
    });
    layer.addTo(map);
    return () => {
      layer.remove();
      renderer.remove();
    };
  }, [graph, map]);

  return null;
}
