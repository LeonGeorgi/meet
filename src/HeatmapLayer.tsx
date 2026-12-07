import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { heatmap } from './heatmap';
import type { Graph, Position } from './routing';

export function HeatmapLayer({ graph, origins, minimum }: { graph: Graph; origins: Position[]; minimum: number }) {
  const map = useMap();

  useEffect(() => {
    const layer = heatmap(graph, origins, minimum).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, graph, origins, minimum]);

  return null;
}
