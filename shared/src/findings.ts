// Works out the key findings from the data, so they stay true when the data changes.
import { findLayer, LEVELS, type Colour, type Layer, type LayerId } from "./config.js";
import { lastDay, resultOf } from "./dates.js";
import { formatPeople, listWords, plural } from "./format.js";
import type { Commitment, Country, Topics } from "./types.js";

/** How one country looks on the front page's map while a finding is shown. */
export interface Place {
  colour: Colour;
  /** From 0 to 1. */
  height: number;
  /** What the finding says about this country, in a few words. */
  tell: string;
}

export interface Key {
  name: string;
  colour: Colour;
  count: number;
}

export interface Finding {
  id: string;
  title: string;
  text: string;
  /** One place for each country, in the order of the countries. */
  places: Place[];
  keys: Key[];
  link: { href: string; text: string };
}

interface Data {
  countries: Country[];
  topics: Topics;
  commitments: Commitment[];
}

const HEIGHT: Record<Colour, number> = { s1: 1, s2: 0.6, s3: 0.42, s4: 0.26, s5: 0.26, s6: 0.08, s0: 0.08 };

const people = (countries: Country[]) => countries.reduce((total, c) => total + (c.population ?? 0), 0);
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Colours every country by a function, and counts each colour for the key. */
function paint(countries: Country[], groups: { name: string; colour: Colour }[], group: (c: Country) => string, tell = group) {
  const places = countries.map(c => {
    const colour = groups.find(g => g.name === group(c))?.colour ?? "s0";
    return { colour, height: HEIGHT[colour], tell: tell(c) };
  });
  const keys = groups.map(g => ({ ...g, count: countries.filter(c => group(c) === g.name).length })).filter(k => k.count);
  return { places, keys: keys.map(({ name, colour, count }) => ({ name, colour, count })) };
}

function onLayer(countries: Country[], id: LayerId) {
  const layer = findLayer(id) as Layer;
  return paint(countries, layer.groups, layer.of, layer.tell ?? layer.of);
}

const seeOnMap = (layer: LayerId) => ({ href: `/?map=${layer}#map`, text: "Explore it on the map" });

function reach({ countries }: Data): Finding {
  const published = countries.filter(c => c.status === "Published");
  const coming = countries.filter(c => !["Published", "Withdrawn", "None found"].includes(c.status)).length;
  return {
    id: "status",
    title: `${Math.round((100 * people(published)) / people(countries))}% of Africans live in a country with a published AI policy`,
    text: `That is ${formatPeople(people(published))} people in ${published.length} countries. ${coming} more countries have launched a policy, are waiting for its approval or are writing one.`,
    ...onLayer(countries, "status"),
    link: { href: "/countries", text: "See every country" },
  };
}

function attention({ countries, topics }: Data): Finding {
  const policies = Object.values(topics.policies), total = policies.length;
  const counted = topics.topics.map(t => ({ ...t, plans: policies.filter(p => p.entries[t.id]?.level === "plan").length }));
  const least = Math.min(...counted.map(t => t.plans));
  const lowest = counted.filter(t => t.plans === least), everywhere = counted.filter(t => t.plans === total);
  const several = lowest.length > 1;
  const shown = lowest[0] ?? counted[0];
  if (!shown) throw new Error("There are no topics");
  const groups: { name: string; colour: Colour }[] = [
    { name: LEVELS.plan.name, colour: "s1" }, { name: LEVELS.mention.name, colour: "s2" }, { name: LEVELS.none.name, colour: "s4" }, { name: "No policy text read", colour: "s6" },
  ];
  const level = (c: Country) => {
    const entry = topics.policies[c.country]?.entries[shown.id];
    return entry ? LEVELS[entry.level].name : "No policy text read";
  };
  return {
    id: "topics",
    title: `${capital(listWords(lowest.map(t => t.name.toLowerCase())))} ${several ? "have" : "has"} the fewest plans: ${least} of ${total} policies set out action on ${several ? "each" : "it"}`,
    text: `${everywhere.length ? `All ${total} do so on ${plural(everywhere.length, "topic")}, such as ${listWords(everywhere.slice(0, 3).map(t => t.name.toLowerCase()))}. ` : ""}The map shows ${shown.name.toLowerCase()}.`,
    ...paint(countries, groups, level),
    link: { href: `/topics/${shown.id}`, text: "Compare the topics" },
  };
}

function followUp({ countries, commitments }: Data, day: string): Finding | null {
  const results = commitments.map(c => resultOf(c, day));
  const ahead = commitments.filter((_, i) => results[i] === "notdue"), passed = commitments.length - ahead.length;
  const progress = results.filter(r => r === "done" || r === "partly").length;
  const inYear = (year: string) => ahead.filter(c => c.due.startsWith(year)).length;
  const [busiest] = ahead.map(c => c.due.slice(0, 4)).sort((a, b) => inYear(b) - inYear(a) || a.localeCompare(b));
  if (!busiest) return null;
  const count = (c: Country) => commitments.filter(x => x.country === c.country).length;
  const groups: { name: string; colour: Colour }[] = [
    { name: "5 or more commitments", colour: "s1" }, { name: "3 or 4", colour: "s2" }, { name: "1 or 2", colour: "s3" }, { name: "None listed", colour: "s6" },
  ];
  const group = (c: Country) => groups[count(c) >= 5 ? 0 : count(c) >= 3 ? 1 : count(c) ? 2 : 3]?.name ?? "";
  return {
    id: "commitments",
    title: `${busiest} is the year to watch: ${inYear(busiest)} of ${commitments.length} commitments are planned for it`,
    text: `${ahead.length} are still ahead. For ${progress} of the ${passed} whose date has passed, public sources show progress.`,
    ...paint(countries, groups, group, c => (count(c) ? plural(count(c), "commitment") : "None listed")),
    link: { href: "/commitments", text: "Follow the commitments" },
  };
}

function aiLaws({ countries }: Data): Finding {
  const at = (stage: Country["ai_stage"]) => countries.filter(c => c.ai_stage === stage).length;
  return {
    id: "ailaw",
    title: `${at("bill")} countries have a bill or draft law about AI, and ${at("planned")} more are planning or writing one`,
    text: at("law") ? `${plural(at("law"), "law")} in force.` : "No AI law in force was found. The list may not be complete, and it does not judge the texts.",
    ...onLayer(countries, "ailaw"),
    link: seeOnMap("ailaw"),
  };
}

function dataLaws({ countries }: Data): Finding {
  const has = (kind: Country["data_law"]) => countries.filter(c => c.data_law === kind);
  const lawOnly = has("law").filter(c => c.status !== "Published").length;
  return {
    id: "law",
    title: `${has("law").length} countries have a data protection law, and ${has("bill").length} more are preparing one`,
    text: `${lawOnly} of the ${has("law").length} have not published an AI policy yet, so rules on personal data often come first.`,
    ...onLayer(countries, "law"),
    link: seeOnMap("law"),
  };
}

function agreements({ countries }: Data): Finding {
  const count = (id: "kigali" | "delhi" | "waico") => countries.filter(c => c[id]).length;
  return {
    id: "kigali",
    title: `${count("kigali")} of ${countries.length} countries are listed as signatories of the Africa Declaration on AI`,
    text: `${count("delhi")} endorsed the New Delhi Declaration of 2026, and ${count("waico")} signed as founding members of the World AI Cooperation Organization.`,
    ...onLayer(countries, "kigali"),
    link: seeOnMap("kigali"),
  };
}

function online({ countries }: Data): Finding {
  const most = countries.filter(c => Math.round(c.internet ?? 0) >= 60), published = countries.filter(c => c.status === "Published");
  return {
    id: "internet",
    title: `In ${most.length} countries, at least 60% of people use the internet`,
    text: `${most.filter(c => c.status === "Published").length} of the ${published.length} countries with a published AI policy are among them.`,
    ...onLayer(countries, "internet"),
    link: seeOnMap("internet"),
  };
}

export const findings = (data: Data, day: string): Finding[] =>
  [reach(data), attention(data), followUp(data, day), aiLaws(data), dataLaws(data), agreements(data), online(data)].filter(f => f !== null);

/** Published policies by year. Years without one are kept, so gaps stay visible. */
export function publishedByYear(countries: Country[]): { year: string; countries: Country[] }[] {
  const published = countries.filter(c => c.status === "Published").sort((a, b) => a.key_date.localeCompare(b.key_date));
  const years = published.map(c => Number(c.key_date.slice(0, 4)));
  const first = Math.min(...years), last = Math.max(...years);
  return Array.from({ length: last - first + 1 }, (_, i) => String(first + i)).map(year => ({ year, countries: published.filter(c => c.key_date.startsWith(year)) }));
}

/** The next commitments to fall due, soonest first. */
export const comingUp = (commitments: Commitment[], day: string) =>
  commitments.filter(c => lastDay(c.due) >= day).sort((a, b) => lastDay(a.due).localeCompare(lastDay(b.due)));
