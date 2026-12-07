export type Position = { lat: number; lng: number };

export const model = {
  walkMetersPerMinute: 80,
  walkDetour: 1.38,
  accessMinutes: 36,
  transferMinutes: 2.7,
  lineChangeMinutes: 5,
  trainMetersPerMinute: { metro: 540, suburban: 740, other: 660 },
};

export function distance(a: Position, b: Position) {
  const longitudeScale = Math.cos(((a.lat + b.lat) * Math.PI) / 360);
  return 111_200 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * longitudeScale);
}

export function walkingTime(a: Position, b: Position) {
  return (distance(a, b) * model.walkDetour) / model.walkMetersPerMinute;
}
