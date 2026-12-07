import TinyQueue from 'tinyqueue';
import { model, walkingTime } from './model.ts';
import type { Position } from './model.ts';

export type { Position } from './model.ts';
export type TravelTime = (destination: Position) => number;
export type RouteStop = Position & { name: string };
export type Route = { minutes: number; network: Position[]; walking: Position[][]; stops: RouteStop[] };

export type Graph = {
  n: number;
  positions: [latitude: number, longitude: number][];
  offsets: number[];
  to: number[];
  weights: number[];
  stations: [name: string, longitude: number, latitude: number, node: number, line: string][];
};

export function minimumMeetingTime(graph: Graph, origins: Position[], times: TravelTime[]) {
  if (origins.length === 1) return 0;
  const center = {
    lat: origins.reduce((sum, origin) => sum + origin.lat, 0) / origins.length,
    lng: origins.reduce((sum, origin) => sum + origin.lng, 0) / origins.length,
  };
  let best = center;
  let minimum = Infinity;
  function sample(position: Position) {
    let latest = 0;
    for (const time of times) {
      latest = Math.max(latest, time(position));
      if (latest >= minimum) return;
    }
    minimum = latest;
    best = position;
  }
  sample(center);
  for (const [, lng, lat] of graph.stations) sample({ lat, lng });
  const span = Math.max(...origins.map((origin) => Math.max(Math.abs(origin.lat - center.lat), Math.abs(origin.lng - center.lng))));
  for (let step = span; step > 0.0001; step /= 2) {
    const anchor = best;
    for (const lat of [-step, 0, step]) {
      for (const lng of [-step, 0, step]) sample({ lat: anchor.lat + lat, lng: anchor.lng + lng });
    }
  }
  return minimum;
}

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
  const stationByNode = new Map(graph.stations.map((station) => [station[3], station]));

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
    timeTo(destination: Position) {
      return bestArrival(destination).minutes;
    },
    routeTo(destination: Position): Route {
      const { minutes, end } = bestArrival(destination);
      const nodes: number[] = [];
      for (let node = end; node !== -1; node = previous[node]) {
        nodes.push(node);
      }
      nodes.reverse();
      const network = nodes.map((node) => {
        const [lat, lng] = graph.positions[node];
        return { lat, lng };
      });
      const passed = nodes.flatMap((node) => {
        const station = stationByNode.get(node);
        return station ? [station] : [];
      });
      const changes = passed.filter((station, index) =>
        index === 0 || index === passed.length - 1 || station[4] !== passed[index - 1][4],
      );
      const stops: RouteStop[] = changes
        .filter((station, index) => index === 0 || station[0] !== changes[index - 1][0])
        .map(([name, lng, lat]) => ({ name, lat, lng }));
      const walking = network.length
        ? [[origin, network[0]], [network[network.length - 1], destination]]
        : [[origin, destination]];
      return { minutes, network, walking, stops };
    },
  };
}
