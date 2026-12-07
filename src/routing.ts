import TinyQueue from 'tinyqueue';
import { model, walkingTime } from './model.ts';
import type { Position } from './model.ts';

export type { Position } from './model.ts';
export type TravelTime = (destination: Position) => number;
export type Route = { minutes: number; network: Position[]; walking: Position[][] };
type Arrival = Position & { time: number };

export function minimumMeetingTime(first: Arrival[], second: Arrival[]) {
  let minimum = walkingTime(first[0], second[0]) / 2;
  for (const a of first) {
    if (a.time >= minimum) continue;
    for (const b of second) {
      if (b.time >= minimum) continue;
      minimum = Math.min(minimum, Math.max(a.time, b.time, (a.time + b.time + walkingTime(a, b)) / 2));
    }
  }
  return minimum;
}

export type Graph = {
  n: number;
  positions: [latitude: number, longitude: number][];
  offsets: number[];
  to: number[];
  weights: number[];
  stations: [name: string, longitude: number, latitude: number, node: number][];
};

export function createRouter(graph: Graph, origin: Position) {
  const distances = new Float64Array(graph.n).fill(Infinity);
  const previous = new Int32Array(graph.n).fill(-1);
  const queue = new TinyQueue<{ node: number; time: number }>([], (a, b) => a.time - b.time);

  function visit(node: number, time: number, from = -1) {
    if (time >= distances[node]) return;
    distances[node] = time;
    previous[node] = from;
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
      visit(graph.to[edge], time + graph.weights[edge], node);
    }
  }

  const stations = graph.stations.map(([, lng, lat, node]) => ({ lat, lng, node, time: distances[node] }));

  function bestArrival(destination: Position) {
    let minutes = walkingTime(origin, destination);
    let end = -1;
    for (const station of stations) {
      if (station.time < minutes) {
        const time = station.time + walkingTime(station, destination);
        if (time < minutes) {
          minutes = time;
          end = station.node;
        }
      }
    }
    return { minutes, end };
  }

  return {
    arrivals: [{ ...origin, time: 0 }, ...stations],
    timeTo(destination: Position) {
      return bestArrival(destination).minutes;
    },
    routeTo(destination: Position): Route {
      const { minutes, end } = bestArrival(destination);
      const network: Position[] = [];
      for (let node = end; node !== -1; node = previous[node]) {
        const [lat, lng] = graph.positions[node];
        network.push({ lat, lng });
      }
      network.reverse();
      const walking = network.length
        ? [[origin, network[0]], [network[network.length - 1], destination]]
        : [[origin, destination]];
      return { minutes, network, walking };
    },
  };
}
