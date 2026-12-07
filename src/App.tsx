import { useEffect, useMemo, useState } from 'react';
import { popup } from 'leaflet';
import { CircleMarker, MapContainer, TileLayer, Tooltip, ZoomControl, useMapEvents } from 'react-leaflet';
import { color, heatmap } from './heatmap';
import { travelTimes } from './routing';
import type { Graph, Position, TravelTime } from './routing';

type MapInteractionProps = {
  graph: Graph;
  origins: Position[];
  times: TravelTime[];
  onSelect: (position: Position) => void;
};

function MapInteraction({ graph, origins, times, onSelect }: MapInteractionProps) {
  const map = useMapEvents({
    click({ latlng }) {
      if (origins.length < 2) {
        onSelect(latlng);
      } else {
        const [a, b] = times.map((time) => Math.round(time(latlng)));
        popup()
          .setLatLng(latlng)
          .setContent(`Start 1: ${a} Min.<br>Start 2: ${b} Min.<br><b>Längere Anfahrt: ${Math.max(a, b)} Min.</b>`)
          .openOn(map);
      }
    },
  });

  useEffect(() => {
    if (origins.length !== 2) return;
    const layer = heatmap(graph, origins).addTo(map);
    return () => {
      layer.remove();
      map.closePopup();
    };
  }, [map, graph, origins]);

  return null;
}

export function App({ graph }: { graph: Graph }) {
  const [origins, setOrigins] = useState<Position[]>([]);
  const times = useMemo(
    () => origins.length === 2 ? origins.map((origin) => travelTimes(graph, origin)) : [],
    [graph, origins],
  );

  return (
    <>
      <MapContainer center={[35.65, 139.68]} zoom={11} minZoom={9} maxZoom={16} zoomControl={false}>
        <ZoomControl position="topright" />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <MapInteraction graph={graph} origins={origins} times={times} onSelect={(position) => setOrigins([...origins, position])} />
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
        {origins.length > 0 && <button onClick={() => setOrigins([])}>Neu wählen</button>}
        <small>Bahn + Fußweg, grob geschätzt. Ohne Fahrplan.<br />
          Bahndaten: <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html">MLIT 2025</a>
        </small>
      </aside>
    </>
  );
}
