export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const wrap = (value, total) => total > 0 ? ((value % total) + total) % total : 0;
export const driftStep = (offset, speed, direction, dt, period) => {
  const sign = direction === 'right' ? 1 : -1;
  return wrap(offset + sign * speed * dt, period);
};
export const rowParallax = (row, pointer, amount, tileStep) =>
  pointer * amount * tileStep * (row % 2 ? -1 : 1);
export const tileLayout = ({ width, height, rows = 4, aspect = 1.33, gap = 16, angle = -10 }) => {
  const safeRows = clamp(Math.round(rows), 1, 12);
  const radians = (angle * Math.PI) / 180;
  const planeHeight = (width * Math.abs(Math.sin(radians)) + height * Math.abs(Math.cos(radians))) * 1.16;
  const planeWidth = (width * Math.abs(Math.cos(radians)) + height * Math.abs(Math.sin(radians))) * 1.16;
  const tileHeight = Math.max(16, (planeHeight - gap * (safeRows - 1)) / safeRows);
  const tileWidth = tileHeight * clamp(aspect, .3, 4);
  const step = tileWidth + gap;
  const count = Math.max(1, Math.ceil(planeWidth / step) + 2);
  return { rows: safeRows, planeWidth, planeHeight, tileWidth, tileHeight, step, count, period: count * step };
};
