// Works out the key findings from the data, so they stay true when the data changes.
import { lastDay, resultOf } from "./dates.js";
import { LEVELS, RESULTS } from "./config.js";
import { formatPeople, listWords, plural } from "./format.js";

const STAGE = { "Published": "full", "Withdrawn": "empty", "None found": "empty" };
const ORDER = ["full", "half", "empty", "later"];

const people = countries => countries.reduce((total, c) => total + (c.population || 0), 0);
const sorted = marks => marks.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
const capital = text => text[0].toUpperCase() + text.slice(1);

function reach(countries) {
  const published = countries.filter(c => c.status === "Published");
  const coming = countries.filter(c => !(c.status in STAGE)).length;
  return {
    title: `${Math.round((100 * people(published)) / people(countries))}% of Africans live in a country with a published AI policy`,
    text: `That is ${formatPeople(people(published))} people in ${published.length} countries. ${coming} more countries have launched a policy, are waiting for its approval or are writing one.`,
    marks: sorted(countries.map(c => STAGE[c.status] || "half")),
    legend: "One square per country. Filled: published. Half: on the way. Empty: none found.",
    link: { address: "#countries", text: "See every country" },
  };
}

function attention({ topics, policies }) {
  const entries = id => Object.values(policies).map(p => p.entries[id]);
  const counted = topics.map(t => ({ ...t, plans: entries(t.id).filter(e => e.level === "plan").length }));
  const total = Object.keys(policies).length, least = Math.min(...counted.map(t => t.plans));
  const lowest = counted.filter(t => t.plans === least), everywhere = counted.filter(t => t.plans === total);
  const several = lowest.length > 1;
  return {
    title: `${capital(listWords(lowest.map(t => t.name.toLowerCase())))} ${several ? "have" : "has"} the fewest plans: ${least} of ${total} policies set out action on ${several ? "each" : "it"}`,
    text: everywhere.length ? `All ${total} do so on ${plural(everywhere.length, "topic")}, such as ${listWords(everywhere.slice(0, 3).map(t => t.name.toLowerCase()))}.` : "",
    marks: sorted(entries(lowest[0].id).map(e => LEVELS[e.level].mark)),
    legend: `One square per policy, on ${lowest[0].name.toLowerCase()}. Filled: sets out action. Half: mentions it. Empty: not found.`,
    link: { address: `#topics-${lowest[0].id}`, text: "Compare the topics" },
  };
}

function followUp(commitments, day) {
  const results = commitments.map(c => resultOf(c, day)), of = name => results.filter(r => r === name).length;
  const ahead = commitments.filter((c, i) => results[i] === "notdue"), passed = commitments.length - ahead.length;
  if (!ahead.length) return null;
  const inYear = year => ahead.filter(c => c.due.startsWith(year)).length;
  const [busiest] = ahead.map(c => c.due.slice(0, 4)).sort((a, b) => inYear(b) - inYear(a) || a.localeCompare(b));
  return {
    title: `${busiest} is the year to watch: ${inYear(busiest)} of ${commitments.length} commitments are planned for it`,
    text: `${ahead.length} are still ahead. For ${of("done") + of("partly")} of the ${passed} whose date has passed, public sources show progress.`,
    marks: sorted(results.map(r => RESULTS[r].mark)),
    legend: "One square per commitment. Filled: done. Half: partly done, or in another form. Empty: no public update found. Dot: still ahead.",
    link: { address: "#commitments", text: "Follow the commitments" },
  };
}

function dataLaws(countries) {
  const has = kind => countries.filter(c => c.data_law === kind);
  const lawOnly = has("law").filter(c => c.status !== "Published").length;
  return {
    title: `${has("law").length} countries have a data protection law, and ${has("bill").length} more are preparing one`,
    text: `${lawOnly} of the ${has("law").length} have not published an AI policy yet, so rules on personal data often come first.`,
    marks: sorted(countries.map(c => ({ law: "full", bill: "half" })[c.data_law] || "empty")),
    legend: "One square per country. Filled: law adopted. Half: bill or draft. Empty: none found.",
    link: { address: "#overview", layer: "law", text: "See it on the map" },
  };
}

function agreements(countries) {
  const count = id => countries.filter(c => c[id]).length;
  return {
    title: `${count("kigali")} of ${countries.length} countries are listed as signatories of the Africa Declaration on AI`,
    text: `${count("delhi")} endorsed the New Delhi Declaration of 2026, and ${count("waico")} signed as founding members of the World AI Cooperation Organization.`,
    marks: sorted(countries.map(c => (c.kigali ? "full" : "empty"))),
    legend: "One square per country. Filled: listed with the Africa Declaration. Empty: not listed.",
    link: { address: "#overview", layer: "kigali", text: "See it on the map" },
  };
}

function online(countries) {
  const most = countries.filter(c => Math.round(c.internet) >= 60), published = countries.filter(c => c.status === "Published");
  return {
    title: `In ${most.length} countries, at least 60% of people use the internet`,
    text: `${most.filter(c => c.status === "Published").length} of the ${published.length} countries with a published AI policy are among them.`,
    marks: sorted(countries.map(c => (most.includes(c) ? "full" : "empty"))),
    legend: "One square per country. Filled: 60% or more. Empty: under 60%, or no figure.",
    link: { address: "#overview", layer: "internet", text: "See it on the map" },
  };
}

/** The findings that the loaded data can support. */
export function findings({ countries, topics, commitments }, day) {
  const context = countries.some(c => c.data_law);
  return [
    context && reach(countries),
    topics && attention(topics),
    commitments?.length && followUp(commitments, day),
    context && dataLaws(countries),
    context && agreements(countries),
    context && online(countries),
  ].filter(Boolean);
}

/** Published policies by year, as [["2023", [countries]], ...]. Years without one are kept, so gaps stay visible. */
export function publishedByYear(countries) {
  const published = countries.filter(c => c.status === "Published").sort((a, b) => a.key_date.localeCompare(b.key_date));
  const first = Number(published[0].key_date.slice(0, 4)), last = Number(published.at(-1).key_date.slice(0, 4));
  return Array.from({ length: last - first + 1 }, (_, i) => String(first + i)).map(year => [year, published.filter(c => c.key_date.startsWith(year))]);
}

/** The next commitments to fall due, soonest first. */
export const comingUp = (commitments, day) =>
  commitments.filter(c => lastDay(c.due) >= day).sort((a, b) => lastDay(a.due).localeCompare(lastDay(b.due)));
