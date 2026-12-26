import type { Place, Shape } from "@tracker/shared";
import { FILL } from "@/lib/palette";

/** The map as a plain picture. It stands in for the raised map until that is ready, or where it cannot run. */
export function FlatMap({ shapes, places, className = "" }: { shapes: Shape[]; places: Place[]; className?: string }) {
  return (
    <svg viewBox="0 0 640 640" aria-hidden="true" className={className}>
      {shapes.map((s, i) => {
        const fill = `stroke-page transition-colors duration-500 ${FILL[places[i]?.colour ?? "s0"]}`;
        return s.dot ? <circle key={s.name} cx={s.x} cy={s.y} r="7" className={fill} /> : <path key={s.name} d={s.d} className={fill} />;
      })}
    </svg>
  );
}
