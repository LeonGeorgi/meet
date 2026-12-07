export function color(extraMinutes: number) {
  const time = Math.max(0, Math.min(extraMinutes, 90));
  const hue = time <= 30 ? 120 - 4 * time : -2.25 * (time - 30);
  const lightness = 48 - Math.max(0, time - 30) / 3;
  return `hsl(${hue} 75% ${lightness}%)`;
}
