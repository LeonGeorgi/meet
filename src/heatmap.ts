import { GridLayer } from 'leaflet';
import type { Coords, DoneCallback } from 'leaflet';
import type { Graph, Position } from './routing';
import type { WorkerResult, WorkerRequest } from './heatmap.worker';

export function heatmap(graph: Graph, origins: Position[], onScaleChange: (minutes: number) => void) {
  const worker = new Worker(new URL('./heatmap.worker.ts', import.meta.url), { type: 'module' });
  const pending = new Map<number, { tile: HTMLCanvasElement; done: DoneCallback }>();
  let nextId = 0;
  worker.postMessage({ type: 'init', graph, origins } satisfies WorkerRequest);

  worker.onmessage = ({ data }: MessageEvent<WorkerResult>) => {
    if (data.type === 'scale') {
      onScaleChange(data.greenUntil);
      return;
    }
    const { tile, done } = pending.get(data.id)!;
    pending.delete(data.id);
    if (tile.isConnected) {
      tile.width = data.bitmap.width;
      tile.height = data.bitmap.height;
      tile.getContext('2d')!.drawImage(data.bitmap, 0, 0);
      done(undefined, tile);
    }
    data.bitmap.close();
  };

  class TravelLayer extends GridLayer {
    createTile({ x, y, z }: Coords, done: DoneCallback) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 16;
      const id = nextId++;
      pending.set(id, { tile, done });
      worker.postMessage({ type: 'tile', id, x, y, z } satisfies WorkerRequest);
      return tile;
    }
  }

  const layer = new TravelLayer({ opacity: 0.5, updateWhenIdle: true });
  layer.once('remove', () => {
    worker.onmessage = null;
    worker.terminate();
  });
  return layer;
}
