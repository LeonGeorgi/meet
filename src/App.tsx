import { useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, ZoomControl, useMapEvents } from 'react-leaflet';
import { color } from './colors';
import { GraphOverlay } from './GraphOverlay';
import { HeatmapLayer } from './HeatmapLayer';
import { travelTimes } from './routing';
import type { Graph, Position } from './routing';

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
  const times = useMemo(
    () => origins.length === 2 ? origins.map((origin) => travelTimes(graph, origin)) : [],
    [graph, origins],
  );
  const minutes = destination ? times.map((time) => Math.round(time(destination))) : [];

  return (
    <>
      <MapContainer center={[35.65, 139.68]} zoom={11} minZoom={9} maxZoom={16} zoomControl={false}>
        <ZoomControl position="topright" />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <MapInteraction onSelect={(position) => {
          if (origins.length < 2) setOrigins([...origins, position]);
          else setDestination(position);
        }} />
        {origins.length === 2 && <HeatmapLayer graph={graph} origins={origins} />}
        {destination && (
          <Popup position={destination}>
            {minutes.map((time, index) => <div key={index}>Start {index + 1}: {time} Min.</div>)}
            <b>Längere Anfahrt: {Math.max(...minutes)} Min.</b>
          </Popup>
        )}
        {showGraph && <GraphOverlay graph={graph} />}
        {origins.map((origin, index) => (
          <CircleMarker key={index} center={origin} radius={8} interactive={false}
            pathOptions={{ color: 'white', fillColor: index === 0 ? '#145cc2' : '#922e9b', fillOpacity: 1, weight: 3 }}>
            <Tooltip permanent direction="top">Start {index + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      <aside>
        <h1>Treffpunkt Tokyo</h1>
        <p>{origins.length < 2 ? `Wähle Startpunkt ${origins.length + 1} auf der Karte.` : 'Tippe auf einen Ort für beide Reisezeiten.'}</p>
        {times.length === 2 && (
          <>
            <div className="legend" style={{ background: `linear-gradient(to right, ${[0, 15, 30, 45, 60, 75, 90, 105, 120].map(color).join(', ')})` }} />
            <div className="ticks">
              {[0, 30, 60, 90, 120].map((minutes) => (
                <span key={minutes} style={{ left: `${minutes / 120 * 100}%` }}>
                  {minutes === 120 ? '120+ Min.' : minutes}
                </span>
              ))}
            </div>
            <p>Die Farbe zeigt die längere Anfahrt.</p>
          </>
        )}
        {origins.length > 0 && <button onClick={() => {
          setOrigins([]);
          setDestination(null);
        }}>Neu wählen</button>}
        <label className="graph-toggle">
          <input type="checkbox" checked={showGraph} onChange={(event) => setShowGraph(event.target.checked)} />
          Bahn-Graph anzeigen
        </label>
        {showGraph && <small>Blau: Stationen · Weiß: weitere Knoten.<br />Verbindungen sind schematisch, inklusive Umstiegen.</small>}
        <small>Bahn + Fußweg, grob geschätzt. Ohne Fahrplan.<br />
          Bahndaten: <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html">MLIT 2025</a>
        </small>
      </aside>
    </>
  );
}
