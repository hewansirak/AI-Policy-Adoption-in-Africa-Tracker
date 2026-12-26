import type { Shape } from "@tracker/shared";

const WIDTH = 560, HEIGHT = 480;

/** The corners of a country on the map. */
function corners(shape: Shape) {
  if (shape.dot) return { left: shape.x, right: shape.x, top: shape.y, bottom: shape.y };
  const points = shape.d.split(/[MLZ]/).filter(Boolean).map(p => p.split(",").map(Number));
  const xs = points.map(([x = 0]) => x), ys = points.map(([, y = 0]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/** The map, close to one country. */
export function CloseUp({ shapes, name }: { shapes: Shape[]; name: string }) {
  const own = shapes.find(s => s.name === name);
  if (!own) return null;
  const { left, right, top, bottom } = corners(own);
  // Room for the neighbours, and never so close that a small country loses its place in Africa.
  const scale = Math.max((right - left) / (WIDTH * 0.45), (bottom - top) / (HEIGHT * 0.5), 0.34);
  const width = WIDTH * scale, height = HEIGHT * scale, middle = [(left + right) / 2, (top + bottom) / 2] as const;
  const look = (s: Shape) => `stroke-page ${s === own ? "fill-s1" : "fill-s6"}`;
  return (
    <svg viewBox={[middle[0] - width / 2, middle[1] - height / 2, width, height].map(n => n.toFixed(1)).join(" ")} aria-hidden="true"
      className="w-full [mask-image:radial-gradient(closest-side,black_62%,transparent)]">
      {shapes.map(s => (s.dot
        ? <circle key={s.name} cx={s.x} cy={s.y} r={6} className={look(s)} />
        : <path key={s.name} d={s.d} strokeWidth={1.6 * scale} className={look(s)} />))}
    </svg>
  );
}
