export const columnFactor = (index, variance) =>
  1 + variance * ((((index * .6180339887 + .35) % 1) * 2) - 1);

export const cycleOffset = (offset, velocity, dt, height) =>
  height > 0 ? ((offset + velocity * dt) % height + height) % height : 0;

export function buildColumns(items, count) {
  if (!items.length) return [];
  const size = Math.max(1, Math.min(Math.trunc(count) || 1, 12, items.length));
  const columns = Array.from({ length: size }, () => []);
  items.forEach((item, index) => columns[index % size].push({ item, index }));
  return columns;
}
