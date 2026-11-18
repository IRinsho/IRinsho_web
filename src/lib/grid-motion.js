export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const wrap = (value, total) => total > 0 ? ((value % total) + total) % total : 0;
export const driftStep = (offset, speed, direction, dt, period) => {
  const sign = direction === 'right' ? 1 : -1;
  return wrap(offset + sign * speed * Math.max(0, dt), period);
};
export const rowParallax = (row, pointer, amount, tileStep) =>
  clamp(pointer, -1, 1) * amount * tileStep * (row % 2 ? -1 : 1);
// Exponential damping gives the same settling time at different refresh rates.
export const damp = (current, target, dt, inertia = .3) =>
  current + (target - current) * (1 - Math.exp(-Math.max(0, dt) / Math.max(.001, inertia)));
export const tileLayout = ({ width, height, rows = 4, aspect = 1.42, gap = 16, angle = -8, sequenceLength = 1 }) => {
  const safeRows = clamp(Math.round(rows), 1, 12);
  const radians = (angle * Math.PI) / 180;
  // Inverse-rotated viewport bounds, with room for the inertial pointer offset.
  const planeHeight = (Math.max(0, width) * Math.abs(Math.sin(radians)) + Math.max(0, height) * Math.abs(Math.cos(radians))) * 1.16;
  const planeWidth = (Math.max(0, width) * Math.abs(Math.cos(radians)) + Math.max(0, height) * Math.abs(Math.sin(radians))) * 1.16;
  const tileHeight = Math.max(16, (planeHeight - gap * (safeRows - 1)) / safeRows);
  const tileWidth = tileHeight * clamp(aspect, .3, 4);
  const step = tileWidth + gap;
  const sequence = Math.max(1, Math.round(sequenceLength));
  // Wrap only after a complete image sequence, so the seam is identical in both directions.
  const count = Math.ceil((Math.ceil(planeWidth / step) + 2) / sequence) * sequence;
  return { rows: safeRows, planeWidth, planeHeight, tileWidth, tileHeight, step, count, period: count * step };
};
