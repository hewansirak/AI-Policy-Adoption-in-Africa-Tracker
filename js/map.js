// The clickable map of Africa.
import { escapeHtml, slugify } from "./format.js";
import { $ } from "./ui.js";
import { TERRITORY } from "./territory.js";

export function drawMap(shapes, countries) {
  const covered = new Set(countries.map(c => c.country));

  const shape = s => {
    if (!covered.has(s.name)) return `<path d="${s.d}" class="territory" fill="url(#hatch)" data-country="${TERRITORY.slug}" tabindex="0" role="button" aria-label="${TERRITORY.name}: not counted, open for details"><title>${TERRITORY.name}: open for details</title></path>`;
    const attributes = `class="country${s.dot ? " island" : ""}" data-country="${slugify(s.name)}" tabindex="0" role="button"`;
    return s.dot ? `<circle cx="${s.x}" cy="${s.y}" r="7" ${attributes}/>` : `<path d="${s.d}" ${attributes}/>`;
  };

  // Larger invisible targets, drawn under the countries, so small islands are easy to tap.
  const target = s => (s.dot ? `<circle cx="${s.x}" cy="${s.y}" r="36" fill="transparent" data-country="${slugify(s.name)}"/>` : "");

  const label = s => (s.label && covered.has(s.name) ? `<text x="${s.lx}" y="${s.ly}" data-for="${slugify(s.name)}">${escapeHtml(s.label)}</text>` : "");

  const islandsLast = [...shapes].sort((a, b) => (a.dot || 0) - (b.dot || 0));
  $("map").innerHTML =
    `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#fff" stroke-opacity=".55" stroke-width="2"/></pattern></defs>` +
    shapes.map(target).join("") + islandsLast.map(shape).join("") + shapes.map(label).join("");
}

/** Colours the map by one of the layers in config.js. Countries outside "picked" fade. */
export function colourMap(countries, layer, picked) {
  const map = $("map");
  for (const c of countries) {
    const id = slugify(c.country), name = layer.of(c), group = layer.groups.find(g => g.name === name);
    const shape = map.querySelector(`.country[data-country="${id}"]`), label = map.querySelector(`[data-for="${id}"]`);
    shape.style.fill = `var(${group?.colour})`;
    shape.setAttribute("aria-label", `${c.country}: ${name}`);
    shape.classList.toggle("faded", Boolean(picked) && picked !== name);
    // White letters on the darkest colour, dark letters on the rest.
    if (label) label.style.fill = group?.colour === "--s6" ? "#fff" : "#10163a";
  }
}

export function setUpTooltip(countries, getLayer) {
  const tip = $("tip"), map = $("map");
  map.addEventListener("pointermove", event => {
    const c = event.pointerType === "mouse" && countries.find(x => slugify(x.country) === event.target.dataset?.country);
    tip.hidden = !c;
    if (!c) return;
    const layer = getLayer();
    tip.innerHTML = `<b>${escapeHtml(c.country)}</b><br>${escapeHtml(layer.tell?.(c) ?? layer.of(c))}`;
    tip.style.left = `${Math.min(event.clientX + 14, innerWidth - tip.offsetWidth - 8)}px`;
    tip.style.top = `${event.clientY + 16}px`;
  });
  map.addEventListener("pointerleave", () => (tip.hidden = true));
}
