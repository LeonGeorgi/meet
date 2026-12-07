import { color } from './colors.ts';
import { createRouter, minimumMeetingTime } from './routing.ts';
import type { Graph, Position, TravelTime } from './routing.ts';

export type WorkerRequest =
  | { type: 'init'; graph: Graph; origins: Position[] }
  | { type: 'tile'; id: number; x: number; y: number; z: number };
export type WorkerResult =
  | { type: 'scale'; greenUntil: number }
  | { type: 'tile'; id: number; bitmap: ImageBitmap };

let times: TravelTime[] = [];
let greenUntil = 0;

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'init') {
    times = data.origins.map((origin) => createRouter(data.graph, origin).timeTo);
    greenUntil = Math.max(30, minimumMeetingTime(data.graph, data.origins, times));
    self.postMessage({ type: 'scale', greenUntil } satisfies WorkerResult);
    return;
  }

  const { id, x, y, z } = data;
  const samples = 16;
  const step = 256 / samples;
  const scale = 256 * 2 ** z;
  const canvas = new OffscreenCanvas(samples, samples);
  const context = canvas.getContext('2d')!;

  for (let row = 0; row < samples; row++) {
    for (let column = 0; column < samples; column++) {
      // Inverse Web Mercator, matching Leaflet's default projection.
      const lng = (x * 256 + (column + 0.5) * step) / scale * 360 - 180;
      const mercator = Math.PI * (1 - 2 * (y * 256 + (row + 0.5) * step) / scale);
      const lat = (2 * Math.atan(Math.exp(mercator)) - Math.PI / 2) * 180 / Math.PI;
      context.fillStyle = color(Math.max(...times.map((time) => time({ lat, lng }))) - greenUntil);
      context.fillRect(column, row, 1, 1);
    }
  }

  const bitmap = canvas.transferToImageBitmap();
  self.postMessage({ type: 'tile', id, bitmap } satisfies WorkerResult, { transfer: [bitmap] });
};
