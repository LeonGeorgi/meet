import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { distance, model, walkingTime } from '../src/model.ts';
import type { Position } from '../src/model.ts';
import type { Graph } from '../src/routing.ts';

type Coordinate = [longitude: number, latitude: number];
type RailwayProperties = { N02_003: string; N02_004: string };
type StationProperties = RailwayProperties & { N02_005: string; N02_005g: string };
type Feature<P> = { properties: P; geometry: { coordinates: Coordinate[] } };

const source = {
  year: 2025,
  url: 'https://nlftp.mlit.go.jp/ksj/gml/data/N02/N02-25/N02-25_GML.zip',
  sha256: 'aaf76af133b2e771e538fabc4646d2e443dc1d5a67b221382a28d744e706cc9f',
};
const bounds = { west: 139, east: 140.5, south: 35.2, north: 36.2 };
const archive = new URL('../.cache/N02-25_GML.zip', import.meta.url);
mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true });
if (!existsSync(archive)) {
  const response = await fetch(source.url);
  if (!response.ok) throw new Error('MLIT download failed: ' + response.status);
  writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
}
if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== source.sha256) {
  throw new Error('MLIT archive differs from the documented source.');
}

function features<P>(name: string): Feature<P>[] {
  const file = 'N02-25_GML/UTF-8/N02-25_' + name + '.geojson';
  const contents = execFileSync('unzip', ['-p', fileURLToPath(archive), file], {
    maxBuffer: 128 * 1024 * 1024,
    encoding: 'utf8',
  });
  return (JSON.parse(contents) as { features: Feature<P>[] }).features;
}

const positions: Position[] = [];
const edges: Map<number, number>[] = [];
const nodeIds = new Map<string, number>();
const stations: Graph['stations'] = [];
const groups = new Map<string, number[]>();
const suburban = new Set(['京王電鉄', '東日本旅客鉄道', '小田急電鉄', '東急電鉄', '京浜急行電鉄']);
const inside = ([lng, lat]: Coordinate) => lng >= bounds.west && lng <= bounds.east && lat >= bounds.south && lat <= bounds.north;
const position = ([lng, lat]: Coordinate): Position => ({ lat, lng });

function connect(a: number, b: number, time: number) {
  if (a === b) return;
  edges[a].set(b, Math.min(edges[a].get(b) ?? Infinity, time));
  edges[b].set(a, Math.min(edges[b].get(a) ?? Infinity, time));
}

function track(properties: RailwayProperties, coordinates: Coordinate[]) {
  const operator = properties.N02_004;
  const line = operator + '/' + properties.N02_003;
  const speed = suburban.has(operator) ? model.trainMetersPerMinute.suburban
    : /地下鉄|メトロ/.test(operator) || operator === '東京都' ? model.trainMetersPerMinute.metro
    : model.trainMetersPerMinute.other;
  let previous: number | undefined;
  const nodes: (number | undefined)[] = [];
  for (const coordinate of coordinates) {
    if (!inside(coordinate)) { previous = undefined; nodes.push(undefined); continue; }
    const key = line + '/' + coordinate.map((value) => value.toFixed(5)).join('/');
    let node = nodeIds.get(key);
    if (node === undefined) {
      node = positions.length;
      nodeIds.set(key, node);
      positions.push(position(coordinate));
      edges.push(new Map());
    }
    if (previous !== undefined) connect(previous, node, distance(positions[previous], positions[node]) / speed);
    nodes.push(node);
    previous = node;
  }
  return nodes;
}

for (const feature of features<RailwayProperties>('RailroadSection')) {
  track(feature.properties, feature.geometry.coordinates);
}
for (const feature of features<StationProperties>('Station')) {
  const coordinates = feature.geometry.coordinates;
  const middle = Math.floor(coordinates.length / 2);
  const center: Coordinate = [
    (coordinates[middle][0] + coordinates[middle - 1][0]) / 2,
    (coordinates[middle][1] + coordinates[middle - 1][1]) / 2,
  ];
  if (!inside(center)) continue;
  const points = [...coordinates.slice(0, middle), center, ...coordinates.slice(middle)];
  const node = track(feature.properties, points)[middle]!;
  stations.push([feature.properties.N02_005, ...center, node, feature.properties.N02_004 + '/' + feature.properties.N02_003]);
  const groupId = feature.properties.N02_005g;
  const group = groups.get(groupId) ?? [];
  group.push(node);
  groups.set(groupId, group);
}

// Transfers follow the official station groups; their duration is our estimate.
const stationLines = new Map(stations.map((station) => [station[3], station[4]]));
for (const group of groups.values()) {
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      const a = group[i];
      const b = group[j];
      const change = stationLines.get(a) === stationLines.get(b) ? 0 : model.lineChangeMinutes;
      connect(a, b, walkingTime(positions[a], positions[b]) + model.transferMinutes + change);
    }
  }
}

// Shape points with two neighbors add no routing choices. Preserve their summed time.
const stationNodes = new Set(stations.map((station) => station[3]));
for (let node = 0; node < edges.length; node++) {
  if (stationNodes.has(node) || edges[node].size !== 2) continue;
  const [[a, first], [b, second]] = [...edges[node]];
  edges[a].delete(node);
  edges[b].delete(node);
  connect(a, b, first + second);
  edges[node].clear();
}
const kept = edges.map((_, node) => node).filter((node) => edges[node].size || stationNodes.has(node));
const ids = new Map(kept.map((node, id) => [node, id]));
const offsets = [0];
const to: number[] = [];
const weights: number[] = [];
for (const node of kept) {
  for (const [neighbor, time] of edges[node]) {
    to.push(ids.get(neighbor)!);
    weights.push(Math.round(time * 1000) / 1000);
  }
  offsets.push(to.length);
}
const graph: Graph = {
  n: kept.length, offsets, to, weights,
  positions: kept.map((node) => [positions[node].lat, positions[node].lng]),
  stations: stations.map(([name, lng, lat, node, line]) => [name, lng, lat, ids.get(node)!, line]),
};
writeFileSync(new URL('../public/graph.json', import.meta.url), JSON.stringify({ source, bounds, model, ...graph }));
console.log(graph.n + ' nodes, ' + to.length + ' directed edges, ' + stations.length + ' station entries');
