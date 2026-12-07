import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { heatmap } from './heatmap';
import type { Graph, Position } from './routing';

type HeatmapLayerProps = { graph: Graph; origins: Position[]; onScaleChange: (minutes: number) => void };

export function HeatmapLayer({ graph, origins, onScaleChange }: HeatmapLayerProps) {
  const map = useMap();

  useEffect(() => {
    const layer = heatmap(graph, origins, onScaleChange).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, graph, origins, onScaleChange]);

  return null;
}
