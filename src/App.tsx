import { useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Pane, Popup, TileLayer, Tooltip, ZoomControl, useMapEvents } from 'react-leaflet';
import { color } from './colors';
import { GraphOverlay } from './GraphOverlay';
import { HeatmapLayer } from './HeatmapLayer';
import { RouteLayer } from './RouteLayer';
import { createRouter, minimumMeetingTime } from './routing';
import type { Graph, Position } from './routing';

const personColors = ['#145cc2', '#922e9b'];

function MapInteraction({ onSelect }: { onSelect: (position: Position) => void }) {
  useMapEvents({
    click({ latlng }) {
      onSelect(latlng);
    },
  });

  return null;
}

export function App({ graph }: { graph: Graph }) {
  const [origins, setOrigins] = useState<Position[]>([]);
  const [destination, setDestination] = useState<Position | null>(null);
  const [showGraph, setShowGraph] = useState(false);
  const routers = useMemo(
    () => origins.length === 2 ? origins.map((origin) => createRouter(graph, origin)) : [],
    [graph, origins],
  );
  const minimum = useMemo(
    () => routers.length === 2 ? minimumMeetingTime(routers[0].arrivals, routers[1].arrivals) : 0,
    [routers],
  );
  const routes = useMemo(
    () => destination ? routers.map((router) => router.routeTo(destination)) : [],
    [routers, destination],
  );
  const minutes = routes.map((route) => Math.round(route.minutes));

  return (
    <>
      <MapContainer center={[35.65, 139.68]} zoom={11} minZoom={9} maxZoom={16} zoomControl={false}>
        <ZoomControl position="topright" />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Bahndaten: <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html">MLIT 2025</a>'
        />
        <MapInteraction onSelect={(position) => {
          if (origins.length < 2) setOrigins([...origins, position]);
          else setDestination(position);
        }} />
        {origins.length === 2 && <HeatmapLayer graph={graph} origins={origins} minimum={minimum} />}
        {destination && (
          <>
            <Pane name="routes" style={{ zIndex: 450 }}>
              {routes.map((route, index) => (
                <RouteLayer key={index} route={route} color={personColors[index]}
                  weight={index === 0 ? 7 : 4} direction={index === 0 ? 'left' : 'right'} />
              ))}
              <CircleMarker center={destination} radius={6} interactive={false}
                pathOptions={{ color: '#182934', fillColor: 'white', fillOpacity: 1, weight: 2 }} />
            </Pane>
            <Popup position={destination}>
              {minutes.map((time, index) => (
                <div key={index} style={{ color: personColors[index] }}>Start {index + 1}: {time} Min.</div>
              ))}
            </Popup>
          </>
        )}
        {showGraph && <GraphOverlay graph={graph} />}
        {origins.map((origin, index) => (
          <CircleMarker key={index} center={origin} radius={8} interactive={false}
            pathOptions={{ color: 'white', fillColor: personColors[index], fillOpacity: 1, weight: 3 }}>
            <Tooltip permanent direction="top">Start {index + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      <aside>
        <p>{origins.length < 2 ? `Startpunkt ${origins.length + 1} wählen` : 'Treffpunkt wählen'}</p>
        {routers.length === 2 && (
          <div>
            <div className="legend" style={{ background: `linear-gradient(to right, ${[0, 15, 30, 45, 60].map(color).join(', ')})` }} />
            <div className="ticks">
              {[0, 15, 30, 60].map((offset) => (
                <span key={offset} style={{ left: `${offset / 60 * 100}%` }}>
                  {Math.round(minimum + offset)}{offset === 60 ? '+ Min.' : ''}
                </span>
              ))}
            </div>
          </div>
        )}
        {origins.length > 0 && <button onClick={() => {
          setOrigins([]);
          setDestination(null);
        }}>Neu wählen</button>}
        <label className="graph-toggle">
          <input type="checkbox" checked={showGraph} onChange={(event) => setShowGraph(event.target.checked)} />
          Bahn-Graph anzeigen
        </label>
      </aside>
    </>
  );
}
