// The first screen: the map and its legend, the key findings, and what is new and next.
import { LAYERS, LAYER_MENU } from "./config.js";
import { comingUp, findings, publishedByYear } from "./findings.js";
import { dueBy } from "./dates.js";
import { escapeHtml, formatDate, plural, safeLink, slugify } from "./format.js";
import { colourMap, drawMap, setUpTooltip } from "./map.js";
import { $, addOptions, countryButton, mark, swatch } from "./ui.js";

const FIRST_CHANGES = 6, NEXT = 6;

/** Returns "pick", which shows a group such as "law:Bill or draft" on the map. "onPick" hears about choices made here. */
export function setUpOverview({ countries, shapes, changes, topics, commitments, day, onPick }) {
  const known = new Set(countries.map(c => c.country));
  const layers = countries.some(c => c.data_law) ? LAYERS : LAYERS.slice(0, 1);
  let layer = layers[0], picked = "";

  $("headline").textContent = `${countries.filter(c => c.status === "Published").length} of ${countries.length} African countries have published a national AI policy`;
  addOptions("jump", countries.map(c => c.country).sort((a, b) => a.localeCompare(b, "en")).map(name => ({ value: slugify(name), name })));
  $("layer").innerHTML = LAYER_MENU.map(([heading, ids]) => `<optgroup label="${heading}">${layers.filter(l => ids.includes(l.id)).map(l =>
    `<option value="${l.id}">${escapeHtml(l.name)}</option>`).join("")}</optgroup>`).join("");
  $("layer").parentElement.hidden = layers.length < 2;
  drawMap(shapes, countries);
  setUpTooltip(countries, () => layer);

  const draw = () => {
    const count = name => countries.filter(c => layer.of(c) === name).length;
    $("layer").value = layer.id;
    $("keys").innerHTML = layer.groups.map(({ name, colour }) =>
      `<button data-group="${escapeHtml(name)}" aria-pressed="${name === picked}">${swatch(colour)}<span>${escapeHtml(name)}</span><b>${count(name)}</b></button>`).join("");
    $("picked").innerHTML = picked ? `<a href="#countries">See ${count(picked) === 1 ? "this country" : `these ${count(picked)} countries`} in the list</a>` : "";
    $("layer-note").textContent = layer.note;
    colourMap(countries, layer, picked);
  };

  const pick = group => {
    const [id, name = ""] = (group || `${layer.id}:`).split(":");
    layer = layers.find(l => l.id === id);
    picked = name;
    draw();
  };

  $("layer").addEventListener("input", event => { pick(`${event.target.value}:`); onPick(""); });
  $("keys").addEventListener("click", event => {
    const name = event.target.closest("button")?.dataset.group;
    if (!name) return;
    const group = name === picked ? "" : `${layer.id}:${name}`;
    pick(group);
    onPick(group);
    // The buttons were drawn again, so focus goes back to the one that was pressed.
    [...$("keys").children].find(b => b.dataset.group === name).focus();
  });
  $("jump").addEventListener("input", event => {
    if (event.target.value) location.hash = event.target.value;
    event.target.value = "";
  });
  draw();

  // Key findings
  $("findings").innerHTML = findings({ countries, topics, commitments }, day).map(f => `
    <li><h3>${escapeHtml(f.title)}</h3><p>${escapeHtml(f.text)}</p>
    <div class="marks" aria-hidden="true">${f.marks.map(kind => mark(kind)).join("")}</div>
    <p class="small soft">${escapeHtml(f.legend)}</p>
    <a href="${f.link.address}"${f.link.layer ? ` data-layer="${f.link.layer}"` : ""}>${escapeHtml(f.link.text)}</a></li>`).join("");
  $("findings").addEventListener("click", event => {
    const id = event.target.closest("[data-layer]")?.dataset.layer;
    if (!id) return;
    pick(`${id}:`);
    $("layer").scrollIntoView({ block: "center" });
    $("layer").focus({ preventScroll: true });
  });

  // Published policies by year
  $("years").innerHTML = publishedByYear(countries).map(([year, list]) =>
    `<li><h3>${year}<span class="soft">${list.length}</span></h3><ul>${list.map(c => `<li><button data-country="${slugify(c.country)}">${escapeHtml(c.country)}</button></li>`).join("")}</ul></li>`).join("");

  // What is new, and what is next
  const change = c => `
    <li><time datetime="${escapeHtml(c.date)}">${formatDate(c.date)}</time><div>${known.has(c.country) ? countryButton(c.country) : `<b>${escapeHtml(c.country)}</b>`}
    <p>${escapeHtml(c.text)} <a href="${safeLink(c.source_url)}">Source</a></p></div></li>`;
  const drawChanges = list => { $("change-list").innerHTML = list.map(change).join(""); };
  drawChanges((changes || []).slice(0, FIRST_CHANGES));
  $("more-changes").hidden = (changes || []).length <= FIRST_CHANGES;
  $("more-changes").textContent = `Show all ${changes?.length} changes`;
  $("more-changes").onclick = () => { drawChanges(changes); $("more-changes").hidden = true; };

  const next = comingUp(commitments || [], day);
  $("next").hidden = !next.length;
  $("next-list").innerHTML = next.slice(0, NEXT).map(c => `
    <li><time datetime="${c.due}">${dueBy(c.due).replace("by", "By")}</time><div>${countryButton(c.country)}<p>${escapeHtml(c.commitment)}</p></div></li>`).join("");
  $("all-next").textContent = `See all ${plural(commitments?.length || 0, "commitment")}`;

  return pick;
}
