export function color(extraMinutes: number) {
  const time = Math.max(0, Math.min(extraMinutes, 60));
  const hue = time <= 30 ? 120 - 4 * time : -3 * (time - 30);
  const lightness = 48 - Math.max(0, time - 30) * 2 / 3;
  return `hsl(${hue} 75% ${lightness}%)`;
}
