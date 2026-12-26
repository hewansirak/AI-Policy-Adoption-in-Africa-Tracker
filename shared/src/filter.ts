// Decides which countries the list shows, and in what order.
import { ALIASES, findLayer, statusRank } from "./config.js";
import { byName, searchable } from "./format.js";
import { mapFacts } from "./join.js";
import type { Country, MapFacts, Topic, TopicEntry } from "./types.js";

/** What the list needs to know about a country, to find it and to show it. */
export type ListFacts = MapFacts & Pick<Country, "title" | "years" | "event" | "notes" | "subregion" | "key_date" | "trackers_disagree" | "check_level" | "population"> & { ai_laws: { name: string }[] };

/** What each policy says on each topic, without its quotes. */
export interface TopicWords {
  topics: Topic[];
  policies: Record<string, { entries: Record<string, Pick<TopicEntry, "level" | "text">> }>;
}

export const listFacts = (c: Country): ListFacts => ({
  ...mapFacts(c), title: c.title, years: c.years, event: c.event, notes: c.notes, subregion: c.subregion, key_date: c.key_date,
  trackers_disagree: c.trackers_disagree, check_level: c.check_level, population: c.population, ai_laws: c.ai_laws.map(({ name }) => ({ name })),
});

export const topicWords = ({ topics, policies }: TopicWords): TopicWords => ({
  topics,
  policies: Object.fromEntries(Object.entries(policies).map(([country, { entries }]) =>
    [country, { entries: Object.fromEntries(Object.entries(entries).map(([id, { level, text }]) => [id, { level, text }])) }])),
});

export const SORTS = {
  progress: { name: "Furthest along", order: (a: ListFacts, b: ListFacts) => statusRank(a.status) - statusRank(b.status) || byName(a, b) },
  name: { name: "Country, A to Z", order: byName },
  newest: { name: "Newest date", order: (a: ListFacts, b: ListFacts) => b.key_date.localeCompare(a.key_date) || byName(a, b) },
  people: { name: "Most people", order: (a: ListFacts, b: ListFacts) => (b.population ?? 0) - (a.population ?? 0) || byName(a, b) },
};

export interface Filters {
  query: string;
  /** A map layer and one of its groups, such as "status:Published" or "law:Bill or draft". */
  group: string;
  region: string;
  year: string;
  sort: string;
  disagree: boolean;
}

export const NO_FILTERS: Filters = { query: "", group: "", region: "", year: "", sort: "progress", disagree: false };

const nameText = (c: ListFacts) => searchable(`${c.country} ${ALIASES[c.country] ?? ""}`);
const allText = (c: ListFacts) => searchable(`${nameText(c)} ${c.title} ${c.event} ${c.notes} ${c.ai_laws.map(l => l.name).join(" ")}`);

/** The topics whose summary for this country contains the search words. */
export function matchingTopics(country: string, query: string, topics: TopicWords): Topic[] {
  const entries = topics.policies[country]?.entries;
  const words = searchable(query).trim();
  if (!entries || words.length < 3) return [];
  return topics.topics.filter(t => {
    const entry = entries[t.id];
    return entry && entry.level !== "none" && searchable(`${t.name} ${entry.text}`).includes(words);
  });
}

/** Whether a country is in a group. No group means every country. */
export function inGroup(country: MapFacts, group: string): boolean {
  if (!group) return true;
  const [layer = "", name] = group.split(":");
  return findLayer(layer)?.of(country) === name;
}

export function filterCountries<T extends ListFacts>(countries: T[], filters: Filters, topics: TopicWords): T[] {
  const words = searchable(filters.query).trim();
  const matches = (c: T) =>
    (!words || allText(c).includes(words) || matchingTopics(c.country, words, topics).length > 0) &&
    inGroup(c, filters.group) &&
    (!filters.region || c.subregion === filters.region) &&
    (!filters.year || c.key_date.startsWith(filters.year)) &&
    (!filters.disagree || c.trackers_disagree === "Yes");
  const { order } = SORTS[filters.sort as keyof typeof SORTS] ?? SORTS.progress;
  // Countries whose own name matches the search come first.
  const nameFirst = (c: T) => (words && nameText(c).includes(words) ? 0 : 1);
  return countries.filter(matches).sort((a, b) => nameFirst(a) - nameFirst(b) || order(a, b));
}
