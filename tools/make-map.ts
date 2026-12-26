// Draws the country shapes in data/shapes.json from Natural Earth data. Run: npm run map
// You only need this to change the map itself, not to update a country.
import fs from "node:fs";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoPath } from "d3-geo";
import { polygonContains } from "d3-polygon";
import clip from "polygon-clipping";
import type { GeometryCollection as Shapes, MultiPolygon, Polygon, Position } from "geojson";
import { merge } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";
import type { GeometryCollection, MultiPolygon as TopoMultiPolygon, Polygon as TopoPolygon, Topology } from "topojson-specification";
import type { CountryRecord } from "@tracker/shared";

type Point = [number, number];
type Parts = Point[][][];

const read = <T>(path: string) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8")) as T;
const SIZE = 640, MARGIN = 8, WESTERN_SAHARA = "Sahrawi Republic";
const names = read<CountryRecord[]>("../data/countries.json").map(c => c.country);

// Names in Natural Earth that differ from the ones used here.
const RENAME: Record<string, string> = {
  "Central African Rep.": "Central African Republic",
  "Congo": "Congo (Republic)",
  "Dem. Rep. Congo": "Congo (Democratic Republic)",
  "Eq. Guinea": "Equatorial Guinea",
  "eSwatini": "Eswatini",
  "S. Sudan": "South Sudan",
  "São Tomé and Principe": "São Tomé and Príncipe",
  "Somaliland": "Somalia",
  "W. Sahara": WESTERN_SAHARA,
};
const SHORT: Record<string, string> = { "Congo (Democratic Republic)": "DR Congo", "Congo (Republic)": "Congo", "Central African Republic": "CAR" };

// Small island states are drawn as dots, because their shapes would be too small to see or tap.
const ISLANDS: Record<string, Point> = {
  "Cabo Verde": [-23.7, 15.6],
  "Comoros": [43.8, -12],
  "Mauritius": [57.55, -20.25],
  "São Tomé and Príncipe": [6.6, 0.4],
  "Seychelles": [55.45, -4.68],
};

const polygon = (coordinates: Position[][]): Polygon => ({ type: "Polygon", coordinates });

// 1. Keep the African countries and simplify their borders together, so neighbours still meet.
interface Named {
  name: string;
}
const atlas = read<Topology<{ countries: GeometryCollection<Named> }>>("../node_modules/world-atlas/countries-50m.json");
const african = atlas.objects.countries.geometries
  .map(g => {
    const { name } = g.properties as Named;
    return { ...g, properties: { name: RENAME[name] ?? name } };
  })
  .filter(g => names.includes(g.properties.name));
const detailed = presimplify({ ...atlas, objects: { africa: { type: "GeometryCollection" as const, geometries: african } } });
const world = simplify(detailed, quantile(detailed, 0.35));

// 2. Join the parts of each country and drop far-away islands that belong to it.
const inAfrica = ([longitude, latitude]: Point) => latitude > -36 && latitude < 38 && longitude > -26 && longitude < 60;
const shapes: Record<string, MultiPolygon> = {};
for (const name of names) {
  const own = world.objects.africa.geometries.filter(g => (g.properties as Named).name === name);
  const shape = merge(world as Topology, own as (TopoPolygon | TopoMultiPolygon)[]);
  shape.coordinates = shape.coordinates.filter(p => {
    const centre = geoCentroid(polygon(p));
    return inAfrica(centre) && !(name === "Equatorial Guinea" && centre[1] < 0);
  });
  shapes[name] = shape;
}

// 3. Natural Earth draws most of Western Sahara as Morocco. Split it at 27° 40' N, the line on the UN map.
{
  const line = 27.6667, sahara = shapes[WESTERN_SAHARA], north = shapes.Morocco;
  if (!sahara || !north) throw new Error("Morocco or Western Sahara is missing");
  const morocco = north.coordinates as Parts;
  const box = (south: number, north: number): Point[][] => [[[-30, south], [10, south], [10, north], [-30, north], [-30, south]]];
  const turn = (ring: Point[]) => ring.slice(1).reduce((sum, [x, y], i) => sum + (x - (ring[i]?.[0] ?? 0)) * (y + (ring[i]?.[1] ?? 0)), 0);
  // d3 needs outer rings clockwise and holes the other way round.
  const rewind = (parts: Parts): Parts => parts.map(p => p.map((ring, i) => (turn(ring) > 0 === (i === 0) ? ring : [...ring].reverse())));
  const drop = (parts: Parts) => parts.filter(p => geoArea(polygon(p)) > 2e-6);
  sahara.coordinates = drop(rewind(clip.union(sahara.coordinates as Parts, clip.intersection(morocco, box(10, line)))));
  north.coordinates = drop(rewind(clip.intersection(morocco, box(line, 45))));
}

// 4. Fit everything into the picture, using a projection that keeps areas true.
const everything: Shapes = { type: "GeometryCollection", geometries: [...Object.values(shapes), { type: "MultiPoint", coordinates: [[58.5, -20], [-25, 16], [56.5, -4.7]] }] };
const projection = geoAzimuthalEqualArea().rotate([-17, -2]).fitExtent([[MARGIN, MARGIN], [SIZE - MARGIN, SIZE - MARGIN]], everything);
const path = geoPath(projection).digits(1);

/** The clear spot for a name nearest the middle of the country, or nothing if it does not fit. */
function placeLabel(name: string, coordinates: Position[][][]) {
  const largest = [...coordinates].sort((a, b) => geoArea(polygon(b)) - geoArea(polygon(a)))[0] ?? [];
  const [outer = [], ...holes] = largest.map(ring => ring.map((point): Point => projection(point as Point) ?? [0, 0]));
  const [[left, top], [right, bottom]] = path.bounds(polygon(largest));
  const [middleX, middleY] = path.centroid(polygon(largest));
  const text = SHORT[name] || name, width = text.length * 6 + 3, height = 11;
  const inside = (point: Point) => polygonContains(outer, point) && !holes.some(h => polygonContains(h, point));
  let best: { distance: number; x: number; y: number } | null = null;
  for (let x = left; x < right; x += 2) {
    for (let y = top; y < bottom; y += 2) {
      const distance = (x - middleX) ** 2 + (y - middleY) ** 2;
      if (best && distance >= best.distance) continue;
      const fits = [...Array(9).keys()].every(i => [-height / 2, 0, height / 2].every(dy => inside([x - width / 2 + (width * i) / 8, y + dy])));
      if (fits) best = { distance, x, y };
    }
  }
  return best ? { label: text, lx: Math.round(best.x), ly: Math.round(best.y + 3.5) } : {};
}

const result = names.sort((a, b) => a.localeCompare(b, "en")).map(name => {
  const island = ISLANDS[name], shape = shapes[name];
  if (island) {
    const [x, y] = (projection(island) ?? []).map(n => Number(n.toFixed(1)));
    return { name, x, y, dot: 1 };
  }
  if (!shape) throw new Error(`${name} has no shape`);
  return { name, ...(name === WESTERN_SAHARA ? {} : placeLabel(name, shape.coordinates)), d: path(shape) };
});
fs.writeFileSync(new URL("../data/shapes.json", import.meta.url), `[\n${result.map(r => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`Drew ${result.length} shapes.`);
