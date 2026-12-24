// Draws the country shapes in data/shapes.json from Natural Earth data. Run: npm run map
// You only need this to change the map itself, not to update a country.
import fs from "node:fs";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoPath } from "d3-geo";
import { polygonContains } from "d3-polygon";
import clip from "polygon-clipping";
import { merge } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";

const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const SIZE = 640, MARGIN = 8, WESTERN_SAHARA = "Western Sahara";
const names = [...read("../data/countries.json").map(c => c.country), WESTERN_SAHARA];

// Names in Natural Earth that differ from the ones used here.
const RENAME = {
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
const SHORT = { "Congo (Democratic Republic)": "DR Congo", "Congo (Republic)": "Congo", "Central African Republic": "CAR" };

// Small island states are drawn as dots, because their shapes would be too small to see or tap.
const ISLANDS = {
  "Cabo Verde": [-23.7, 15.6],
  "Comoros": [43.8, -12],
  "Mauritius": [57.55, -20.25],
  "São Tomé and Príncipe": [6.6, 0.4],
  "Seychelles": [55.45, -4.68],
};

const polygon = coordinates => ({ type: "Polygon", coordinates });

// 1. Keep the African countries and simplify their borders together, so neighbours still meet.
let world = read("../node_modules/world-atlas/countries-50m.json");
const geometries = world.objects.countries.geometries
  .map(g => ({ ...g, name: RENAME[g.properties.name] || g.properties.name }))
  .filter(g => names.includes(g.name));
world.objects = { africa: { type: "GeometryCollection", geometries } };
world = presimplify(world);
world = simplify(world, quantile(world, 0.35));

// 2. Join the parts of each country and drop far-away islands that belong to it.
const inAfrica = ([longitude, latitude]) => latitude > -36 && latitude < 38 && longitude > -26 && longitude < 60;
const shapes = {};
for (const name of names) {
  const shape = merge(world, world.objects.africa.geometries.filter(g => g.name === name));
  shape.coordinates = shape.coordinates.filter(p => {
    const centre = geoCentroid(polygon(p));
    return inAfrica(centre) && !(name === "Equatorial Guinea" && centre[1] < 0);
  });
  shapes[name] = shape;
}

// 3. Natural Earth draws most of Western Sahara as Morocco. Split it at 27° 40' N, the line on the UN map.
{
  const line = 27.6667, morocco = shapes.Morocco.coordinates;
  const box = (south, north) => [[[-30, south], [10, south], [10, north], [-30, north], [-30, south]]];
  const turn = ring => ring.slice(1).reduce((sum, [x, y], i) => sum + (x - ring[i][0]) * (y + ring[i][1]), 0);
  // d3 needs outer rings clockwise and holes the other way round.
  const rewind = parts => parts.map(p => p.map((ring, i) => (turn(ring) > 0 === (i === 0) ? ring : [...ring].reverse())));
  const drop = parts => parts.filter(p => geoArea(polygon(p)) > 2e-6);
  shapes[WESTERN_SAHARA].coordinates = drop(rewind(clip.union(shapes[WESTERN_SAHARA].coordinates, clip.intersection(morocco, box(10, line)))));
  shapes.Morocco.coordinates = drop(rewind(clip.intersection(morocco, box(line, 45))));
}

// 4. Fit everything into the picture, using a projection that keeps areas true.
const everything = { type: "GeometryCollection", geometries: [...Object.values(shapes), { type: "MultiPoint", coordinates: [[58.5, -20], [-25, 16], [56.5, -4.7]] }] };
const projection = geoAzimuthalEqualArea().rotate([-17, -2]).fitExtent([[MARGIN, MARGIN], [SIZE - MARGIN, SIZE - MARGIN]], everything);
const path = geoPath(projection).digits(1);

/** The clear spot for a name nearest the middle of the country, or nothing if it does not fit. */
function placeLabel(name, coordinates) {
  const largest = [...coordinates].sort((a, b) => geoArea(polygon(b)) - geoArea(polygon(a)))[0];
  const [outer, ...holes] = largest.map(ring => ring.map(projection));
  const [[left, top], [right, bottom]] = path.bounds(polygon(largest));
  const [middleX, middleY] = path.centroid(polygon(largest));
  const text = SHORT[name] || name, width = text.length * 6 + 3, height = 11;
  const inside = point => polygonContains(outer, point) && !holes.some(h => polygonContains(h, point));
  let best = null;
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
  if (ISLANDS[name]) {
    const [x, y] = projection(ISLANDS[name]).map(n => Number(n.toFixed(1)));
    return { name, x, y, dot: 1 };
  }
  return { name, ...(name === WESTERN_SAHARA ? {} : placeLabel(name, shapes[name].coordinates)), d: path(shapes[name]) };
});
fs.writeFileSync(new URL("../data/shapes.json", import.meta.url), `[\n${result.map(r => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`Drew ${result.length} shapes.`);
