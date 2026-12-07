import { useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Pane, Popup, TileLayer, Tooltip, ZoomControl, useMapEvents } from 'react-leaflet';
import { color } from './colors';
import { mapCursor } from './cursor';
import { GraphOverlay } from './GraphOverlay';
import { HeatmapLayer } from './HeatmapLayer';
import { RouteLayer } from './RouteLayer';
import { createRouter } from './routing';
import type { Graph, Position } from './routing';

const personColors = ['#145cc2', '#922e9b', '#b44c00', '#008469', '#b83b5e', '#705519'];
type Person = Position & { id: number };

function MapInteraction({ onSelect }: { onSelect: (position: Position) => void }) {
  useMapEvents({
    click({ latlng }) {
      onSelect(latlng);
    },
  });

  return null;
}

export function App({ graph }: { graph: Graph }) {
  const [origins, setOrigins] = useState<Person[]>([]);
  const [destination, setDestination] = useState<Position | null>(null);
  const [showGraph, setShowGraph] = useState(false);
  const [adding, setAdding] = useState(false);
  const [greenUntil, setGreenUntil] = useState<number | null>(null);
  const nextId = personColors.findIndex((_, id) => !origins.some((origin) => origin.id === id));
  const routers = useMemo(
    () => origins.map((origin) => createRouter(graph, origin)),
    [graph, origins],
  );
  const routes = useMemo(
    () => destination ? routers.map((router) => router.routeTo(destination)) : [],
    [routers, destination],
  );
  const minutes = routes.map((route) => Math.round(route.minutes));
  const cursor = adding ? mapCursor(personColors[nextId]) : origins.length > 0 ? mapCursor() : 'grab';

  function removePerson(id: number) {
    const remaining = origins.filter((origin) => origin.id !== id);
    setOrigins(remaining);
    setGreenUntil(null);
    setAdding(false);
    if (remaining.length === 0) setDestination(null);
  }

  return (
    <div style={{ cursor }}>
      <MapContainer center={[35.65, 139.68]} zoom={11} minZoom={9} maxZoom={16} zoomControl={false}>
        <ZoomControl position="topright" />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Railway data: <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html">MLIT 2025</a>'
        />
        <MapInteraction onSelect={(position) => {
          if (adding) {
            setOrigins([...origins, { lat: position.lat, lng: position.lng, id: nextId }].sort((a, b) => a.id - b.id));
            setAdding(false);
            setGreenUntil(null);
          } else if (origins.length > 0) setDestination(position);
        }} />
        {origins.length > 0 && <HeatmapLayer graph={graph} origins={origins} onScaleChange={setGreenUntil} />}
        {destination && (
          <>
            <Pane name="routes" style={{ zIndex: 450 }}>
              {routes.map((route, index) => (
                <RouteLayer key={origins[index].id} route={route} color={personColors[origins[index].id]}
                  weight={2 + 2 * (origins.length - index)} direction={index % 2 === 0 ? 'left' : 'right'}
                  labelOffset={14 * (index - (origins.length - 1) / 2)} />
              ))}
              <CircleMarker center={destination} radius={6} interactive={false}
                pathOptions={{ color: '#182934', fillColor: 'white', fillOpacity: 1, weight: 2 }} />
            </Pane>
            <Popup key={origins.length} position={destination} closeButton={false}>
              <button className="icon-button close-destination" aria-label="Clear meeting point"
                onClick={(event) => {
                  event.stopPropagation();
                  setDestination(null);
                }}>×</button>
              {minutes.map((time, index) => (
                <div key={origins[index].id} style={{ color: personColors[origins[index].id] }}>Person {origins[index].id + 1}: {time} min</div>
              ))}
            </Popup>
          </>
        )}
        {showGraph && <GraphOverlay graph={graph} />}
        {origins.map((origin) => (
          <CircleMarker key={origin.id} center={origin} radius={8} interactive={false}
            pathOptions={{ color: 'white', fillColor: personColors[origin.id], fillOpacity: 1, weight: 3 }}>
            <Tooltip permanent direction="top">Person {origin.id + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      {(adding || origins.length > 0) && (
        <p className="map-instruction" role="status">{adding ? `Choose starting point ${nextId + 1}` : 'Choose a meeting point'}</p>
      )}
      <aside>
        {origins.length > 0 && (
          <ul className="people" aria-label="People">
            {origins.map((origin) => (
              <li key={origin.id}>
                <span style={{ color: personColors[origin.id] }}>Person {origin.id + 1}</span>
                <button className="icon-button" aria-label={`Remove person ${origin.id + 1}`}
                  onClick={() => removePerson(origin.id)}>×</button>
              </li>
            ))}
          </ul>
        )}
        <button aria-pressed={adding} disabled={origins.length === personColors.length}
          onClick={() => setAdding(!adding)}>
          {adding ? 'Cancel' : `Add person (${origins.length}/${personColors.length})`}
        </button>
        {greenUntil !== null && (
          <div>
            <div className="legend" style={{ background: `linear-gradient(to right, ${[0, 15, 30, 45, 60, 75, 90].map(color).join(', ')})` }} />
            <div className="ticks">
              {[0, 30, 60, 90].map((offset) => (
                <span key={offset} style={{ left: `${offset / 90 * 100}%` }}>
                  {offset === 0 ? '≤' : ''}{Math.round(greenUntil + offset)}{offset === 90 ? '+ min' : ''}
                </span>
              ))}
            </div>
          </div>
        )}
        {origins.length > 0 && <button onClick={() => {
          setOrigins([]);
          setDestination(null);
          setGreenUntil(null);
          setAdding(false);
        }}>Reset</button>}
        <label className="graph-toggle">
          <input type="checkbox" checked={showGraph} onChange={(event) => setShowGraph(event.target.checked)} />
          Show railway graph
        </label>
      </aside>
    </div>
  );
}
