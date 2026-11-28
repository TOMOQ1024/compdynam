export type Point = { x: number; y: number };
export type Viewport = { origin: Point; radius: number };

export const defaultViewport: Viewport = { origin: { x: 0, y: 0 }, radius: 2 };

const FLOAT_MAX = 3.4028234663852886e38;

export function normalizeViewport({ origin, radius }: Viewport): Viewport {
  return {
    origin: {
      x: Math.abs(origin.x) <= FLOAT_MAX ? origin.x : 0,
      y: Math.abs(origin.y) <= FLOAT_MAX ? origin.y : 0,
    },
    radius: Number.isFinite(radius) && radius > 0
      ? Math.min(1e9, Math.max(1e-12, radius))
      : defaultViewport.radius,
  };
}

export function moveViewport(
  current: Viewport,
  from: Point,
  to: Point,
  zoom = 1,
): Viewport {
  const { origin, radius } = current;
  const nextRadius = Math.min(1e9, Math.max(1e-12, radius * zoom));
  // Keep the same complex point under the cursor or the midpoint of the pinch.
  return normalizeViewport({
    origin: {
      x: origin.x + from.x * radius - to.x * nextRadius,
      y: origin.y + from.y * radius - to.y * nextRadius,
    },
    radius: nextRadius,
  });
}
