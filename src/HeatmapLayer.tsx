import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { heatmap } from './heatmap';
import type { Graph, Position } from './routing';

export function HeatmapLayer({ graph, origins }: { graph: Graph; origins: Position[] }) {
  const map = useMap();

  useEffect(() => {
    const layer = heatmap(graph, origins).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, graph, origins]);

  return null;
}
