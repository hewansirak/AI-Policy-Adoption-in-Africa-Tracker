// The searchable list of countries.
import { LAYERS } from "./config.js";
import { escapeHtml, formatDate, searchable, slugify, toCsv } from "./format.js";
import { filterCountries, matchingTopics } from "./filter.js";
import { $, addOptions, copy, countryButton, documentTitle, isUnverified, statusChip } from "./ui.js";
import { countryRows, offerCsv } from "./downloads.js";

const FIELDS = ["query", "group", "region", "year", "sort"];
const FIRST_ROWS = 20;

function row(c, query, topics) {
  // Say why a country matched when the words are not in its name or title.
  const obvious = !query || searchable(`${c.country} ${c.title}`).includes(searchable(query).trim());
  const found = obvious ? [] : matchingTopics(c, query, topics);
  const why = found.length ? `<span class="small soft">Found under: ${escapeHtml(found.map(t => t.name).join(", "))}</span>` : "";
  const check = isUnverified(c) ? `<span class="warn">Not yet verified</span>` : escapeHtml(c.check_level);
  const disagree = c.trackers_disagree === "Yes" ? `<span class="warn">Sources disagree</span>` : "";
  return `<tr>
    <td data-l="Country">${countryButton(c.country)}</td>
    <td data-l="Status">${statusChip(c.status)}</td>
    <td data-l="Document">${c.title || why ? `<span>${documentTitle(c)}${why}</span>` : ""}</td>
    <td data-l="Latest date">${formatDate(c.key_date)}</td>
    <td data-l="Checked"><span>${check}${disagree}</span></td>
  </tr>`;
}

/** Returns the filters, so they can be saved and changed from the map. "onGroup" hears about a new group. */
export function setUpList(countries, topics, { saved, onGroup }) {
  let shown = [], showAll = false;
  const layers = countries.some(c => c.data_law) ? LAYERS : LAYERS.slice(0, 1);
  $("group").insertAdjacentHTML("beforeend", layers.map(l =>
    `<optgroup label="${escapeHtml(l.name)}">${l.groups.map(g => `<option value="${l.id}:${escapeHtml(g.name)}">${escapeHtml(g.name)}</option>`).join("")}</optgroup>`).join(""));
  addOptions("region", [...new Set(countries.map(c => c.subregion))].sort());
  addOptions("year", [...new Set(countries.map(c => c.key_date.slice(0, 4)).filter(Boolean))].sort().reverse());

  const read = () => ({ ...Object.fromEntries(FIELDS.map(id => [id, $(id).value])), disagree: $("disagree").checked });
  const draw = () => {
    const filters = read();
    shown = filterCountries(countries, filters, topics);
    const visible = showAll ? shown : shown.slice(0, FIRST_ROWS);
    $("rows").innerHTML = visible.map(c => row(c, filters.query, topics)).join("");
    $("count").textContent = shown.length === countries.length ? `All ${countries.length} countries` : `${shown.length} of ${countries.length} countries`;
    $("none").hidden = shown.length > 0;
    $("more").hidden = visible.length === shown.length;
    $("more").textContent = `Show all ${shown.length} countries`;
  };

  if (saved) {
    FIELDS.forEach(id => { if (saved[id] != null) $(id).value = saved[id]; });
    $("disagree").checked = Boolean(saved.disagree);
  }
  FIELDS.forEach(id => $(id).addEventListener("input", draw));
  $("group").addEventListener("input", () => onGroup($("group").value));
  $("disagree").addEventListener("input", draw);
  $("query").addEventListener("keydown", event => {
    if (event.key === "Enter" && shown.length) location.hash = slugify(shown[0].country);
  });
  $("reset").onclick = () => {
    FIELDS.forEach(id => ($(id).value = id === "sort" ? "progress" : ""));
    $("disagree").checked = false;
    onGroup("");
    draw();
  };
  $("more").onclick = () => { showAll = true; draw(); };
  $("copy-csv").onclick = event => copy(event.currentTarget, toCsv(countryRows(shown)), `Copied ${shown.length} countries`);
  offerCsv($("download"), "african-ai-policies.csv", () => countryRows(shown));
  draw();

  return { read, setGroup: group => { $("group").value = group; draw(); } };
}
