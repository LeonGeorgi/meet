export function mapCursor(color?: string) {
  const shape = color
    ? `<path d="M16 30S5 19 5 12a11 11 0 0 1 22 0c0 7-11 18-11 18Z" fill="${color}" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white"/>`
    : '<path d="M8 30V2" stroke="white" stroke-width="4"/><path d="M8 30V2" stroke="#182934" stroke-width="2"/><path d="M9 3h17l-5 6 5 6H9Z" fill="#182934" stroke="white" stroke-width="2"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">${shape}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${color ? 16 : 8} 30, crosshair`;
}
