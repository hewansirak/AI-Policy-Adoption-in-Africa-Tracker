// Decides which countries the list shows, and in what order.
import { ALIASES, LAYERS } from "./config.js";
import { searchable, statusRank } from "./format.js";

const byName = (a, b) => a.country.localeCompare(b.country, "en");

const SORTS = {
  progress: (a, b) => statusRank(a.status) - statusRank(b.status) || byName(a, b),
  name: byName,
  newest: (a, b) => b.key_date.localeCompare(a.key_date) || byName(a, b),
  people: (a, b) => (b.population || 0) - (a.population || 0) || byName(a, b),
};

const nameText = c => searchable(`${c.country} ${ALIASES[c.country] || ""}`);
const allText = c => searchable(`${c.country} ${ALIASES[c.country] || ""} ${c.title} ${c.event} ${c.notes} ${(c.ai_laws || []).map(l => l.name).join(" ")}`);

/** The map layers that the loaded data can support. */
export const layersFor = countries => LAYERS.filter(l => !l.needs || countries.some(c => c[l.needs]));

/** The topics whose summary for this country contains the search words. */
export function matchingTopics(country, query, topics) {
  const entries = topics?.policies?.[country.country]?.entries;
  const words = searchable(query).trim();
  if (!entries || words.length < 3) return [];
  return topics.topics.filter(t => entries[t.id] && entries[t.id].level !== "none" && searchable(`${t.name} ${entries[t.id].text}`).includes(words));
}

/** Whether a country is in a group such as "status:Published" or "law:Bill or draft". No group means every country. */
export function inGroup(country, group) {
  if (!group) return true;
  const [layer, name] = group.split(":");
  return LAYERS.find(l => l.id === layer)?.of(country) === name;
}

export function filterCountries(countries, filters, topics) {
  const words = searchable(filters.query).trim();
  const matches = c =>
    (!words || allText(c).includes(words) || matchingTopics(c, words, topics).length > 0) &&
    inGroup(c, filters.group) &&
    (!filters.region || c.subregion === filters.region) &&
    (!filters.year || c.key_date.startsWith(filters.year)) &&
    (!filters.disagree || c.trackers_disagree === "Yes");
  const order = SORTS[filters.sort] || SORTS.progress;
  // Countries whose own name matches the search come first.
  const nameFirst = c => (words && nameText(c).includes(words) ? 0 : 1);
  return countries.filter(matches).sort((a, b) => nameFirst(a) - nameFirst(b) || order(a, b));
}
