import TinyQueue from 'tinyqueue';
import { model, walkingTime } from './model.ts';
import type { Position } from './model.ts';

export type { Position } from './model.ts';
export type TravelTime = (destination: Position) => number;

export type Graph = {
  n: number;
  positions: [latitude: number, longitude: number][];
  offsets: number[];
  to: number[];
  weights: number[];
  stations: [name: string, longitude: number, latitude: number, node: number][];
};

export function travelTimes(graph: Graph, origin: Position): TravelTime {
  const distances = new Float64Array(graph.n).fill(Infinity);
  const queue = new TinyQueue<{ node: number; time: number }>([], (a, b) => a.time - b.time);

  function visit(node: number, time: number) {
    if (time >= distances[node]) return;
    distances[node] = time;
    queue.push({ node, time });
  }

  for (const [, lng, lat, node] of graph.stations) {
    const time = walkingTime(origin, { lat, lng });
    if (time < model.accessMinutes) visit(node, time);
  }

  while (queue.length) {
    const { node, time } = queue.pop()!;
    if (time > distances[node]) continue;
    for (let edge = graph.offsets[node]; edge < graph.offsets[node + 1]; edge++) {
      visit(graph.to[edge], time + graph.weights[edge]);
    }
  }

  const stations = graph.stations.map(([, lng, lat, node]) => ({ lat, lng, time: distances[node] }));

  return (destination) => {
    let best = walkingTime(origin, destination);
    for (const station of stations) {
      if (station.time < best) {
        best = Math.min(best, station.time + walkingTime(station, destination));
      }
    }
    return best;
  };
}
