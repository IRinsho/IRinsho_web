export const wrapIndex = (index, length) => length ? ((index % length) + length) % length : 0;
export function orderAt(active, length) {
  return Array.from({ length }, (_, depth) => wrapIndex(active + depth, length));
}
export function dragIntent(dx, dy, touch = false) {
  const threshold = touch ? 10 : 5;
  if (Math.abs(dx) <= threshold && Math.abs(dy) <= threshold) return 'pending';
  if (touch && Math.abs(dy) > Math.abs(dx)) return 'scroll';
  return 'drag';
}
export function springStep(value, velocity, target, elapsed, stiffness = 170, damping = 22) {
  const dt = Math.min(.04, Math.max(0, elapsed));
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    velocity += ((target - value) * stiffness - velocity * damping) * h;
    value += velocity * h;
  }
  return { value, velocity };
}
export function stackBounds(width, height, count, dx, dy, depth, skew) {
  const corners = [];
  const tangent = Math.tan(skew * Math.PI / 180);
  for (let q = 0; q < count; q++) {
    const perspective = 900 / (900 + q * depth);
    for (const x of [-width / 2, width / 2]) for (const y of [-height / 2, height / 2]) {
      corners.push([(x + q * dx) * perspective, (y + x * tangent - q * dy) * perspective]);
    }
  }
  const xs = corners.map(point => point[0]), ys = corners.map(point => point[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  return { width: maxX - minX + 64, height: maxY - minY + 64, x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}
export const shouldAnimate = ({ alive, visible, hidden, paused, reduced }) => alive && visible && !hidden && !paused && !reduced;
export const shouldAutoplay = state => shouldAnimate(state) && state.count > 1 && !state.hovered && !state.focused && !state.busy;
