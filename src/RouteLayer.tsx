import { CircleMarker, Polyline, Tooltip } from 'react-leaflet';
import type { Route } from './routing';

type RouteLayerProps = { route: Route; color: string; weight: number; direction: 'left' | 'right'; labelOffset: number };

export function RouteLayer({ route, color, weight, direction, labelOffset }: RouteLayerProps) {
  const opposite = direction === 'left' ? 'right' : 'left';
  return (
    <>
      <Polyline positions={route.network} interactive={false} pathOptions={{ color, weight, opacity: 0.9 }} />
      <Polyline positions={route.walking} interactive={false} pathOptions={{ color, weight: weight - 1, dashArray: '6 8' }} />
      {route.stops.map((stop, index) => {
        const labelDirection = index === 0 || index === route.stops.length - 1 ? direction : opposite;
        return (
          <CircleMarker key={index} center={stop} radius={4} interactive={false}
            pathOptions={{ color, weight: 2, fillColor: 'white', fillOpacity: 1 }}>
            <Tooltip key={`${labelDirection}-${labelOffset}`} pane="tooltipPane" permanent direction={labelDirection}
              offset={[0, labelOffset]}>
              <span style={{ color }}>{stop.name}</span>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </>
  );
}
