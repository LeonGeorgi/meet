import { Polyline } from 'react-leaflet';
import type { Route } from './routing';

export function RouteLayer({ route, color, weight }: { route: Route; color: string; weight: number }) {
  return (
    <>
      <Polyline positions={route.network} interactive={false} pathOptions={{ color, weight, opacity: 0.9 }} />
      <Polyline positions={route.walking} interactive={false} pathOptions={{ color, weight: weight - 1, dashArray: '6 8' }} />
    </>
  );
}
