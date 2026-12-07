export function color(minutes: number) {
  const time = Math.min(minutes, 120);
  const hue = time <= 60 ? 180 - 3 * time : -1.5 * (time - 60);
  const lightness = 48 - Math.max(0, time - 60) / 3;
  return `hsl(${hue} 75% ${lightness}%)`;
}
