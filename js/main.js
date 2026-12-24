// Loads the data and starts each part of the page.
import { AGREEMENTS, AI_LAWS, CHECKS, CORRECTIONS_URL, LEVELS, RESULTS, STATUSES } from "./config.js";
import { formatDate, linkify, safeLink, slugify } from "./format.js";
import { today } from "./dates.js";
import { withAiLaws } from "./ailaws.js";
import { aiLawRows, commitmentRows, countryRows, offerCsv, topicRows } from "./downloads.js";
import { setUpCommitments } from "./commitments.js";
import { setUpCompare } from "./compare.js";
import { setUpCountryPanel } from "./country.js";
import { setUpList } from "./list.js";
import { setUpOverview } from "./overview.js";
import { setUpSearch } from "./search.js";
import { setUpTopics } from "./topics.js";
import { startRouter } from "./router.js";
import { $, countryButton, mark, statusChip, swatch } from "./ui.js";

/** Loads one data file. The page can start without the optional ones. */
async function load(name, optional) {
  const response = await fetch(`data/${name}.json`).catch(error => { if (!optional) throw error; });
  if (response?.ok) return response.json();
  if (optional) return null;
  throw new Error(`Could not load ${name}`);
}

function fillMethod({ countries, topics, commitments, aiLaws, day }) {
  const disputed = countries.filter(c => c.trackers_disagree === "Yes");
  const meanings = (labels, picture) => labels.map(l => `<dt>${picture(l)}${l.name}</dt><dd>${l.meaning}</dd>`).join("");
  $("dispute-title").textContent = `Sources disagree on ${disputed.length} countries`;
  $("dispute-list").innerHTML = disputed.map(c => `<div>${countryButton(c.country)}${statusChip(c.status)}<p>${linkify(c.notes)}</p></div>`).join("");
  $("status-meanings").innerHTML = meanings(STATUSES, s => swatch(s.colour));
  $("level-meanings").innerHTML = meanings(Object.values(LEVELS), l => mark(l.mark));
  $("result-meanings").innerHTML = meanings(Object.entries(RESULTS).filter(([id]) => id !== "unchecked").map(([, r]) => r), r => mark(r.mark));
  $("ai-law-meanings").innerHTML = meanings(Object.values(AI_LAWS), s => swatch(s.colour));
  $("check-meanings").innerHTML = CHECKS.map(c => `<dt>${c.name}: ${countries.filter(x => x.check_level === c.name).length}</dt><dd>${c.unverified ? "Not yet verified. " : ""}${c.meaning}</dd>`).join("");
  $("agreement-sources").innerHTML = AGREEMENTS.map(a => `<dt>${a.name}</dt><dd>${a.note} ${a.sources.map(([name, url]) => `<a href="${url}">${name}</a>`).join(", ")}.</dd>`).join("");
  $("updated").textContent = `Last updated ${formatDate(countries.map(c => c.last_checked).sort().pop())}.`;
  const waiting = countries.filter(c => !c.second_check).map(c => c.country);
  $("second-check").hidden = !waiting.length;
  $("second-check").textContent = `A second check has confirmed ${countries.length - waiting.length} of ${countries.length} country statuses.${waiting.length <= 3 ? ` Waiting for a second source: ${waiting.join(", ")}.` : ""} Open the source before you rely on a fact.`;
  if (safeLink(CORRECTIONS_URL)) { $("correct").href = CORRECTIONS_URL; $("correct").hidden = false; }
  offerCsv($("get-countries"), "african-ai-policies.csv", () => countryRows(countries));
  if (aiLaws) offerCsv($("get-ai-laws"), "african-ai-bills-and-laws.csv", () => aiLawRows(aiLaws));
  if (topics) offerCsv($("get-topics"), "african-ai-policy-topics.csv", () => topicRows(topics, countries));
  if (commitments) offerCsv($("get-commitments"), "african-ai-commitments.csv", () => commitmentRows(commitments, topics, countries, day));
}

function start({ countries: records, shapes, context, texts, changes, topics, commitments, "ai-laws": aiLaws }, saved) {
  const day = today();
  const extra = Object.fromEntries((context || []).map(c => [c.country, c]));
  const countries = withAiLaws(records.map(c => ({ ...c, ...extra[c.country], text: texts?.find(t => t.country === c.country) })), aiLaws);
  const data = { countries, shapes, changes, topics, commitments: topics && commitments, aiLaws, day };

  // The map and the list share one choice of group, such as "Published".
  let list, back;
  const pick = setUpOverview({ ...data, onPick: group => list.setGroup(group) });
  list = setUpList(countries, topics, { saved: saved?.filters, onGroup: pick });
  if (saved?.filters?.group) pick(saved.filters.group);
  window.claude?.hot?.snapshot?.(() => ({ filters: list.read(), search: $("text-query").value }));
  if (saved?.search) $("text-query").value = saved.search;

  const views = { compare: setUpCompare(countries, topics, data.commitments) };
  if (topics) views.topics = setUpTopics(countries, topics);
  if (data.commitments) views.commitments = setUpCommitments(countries, topics, commitments, day);
  const search = texts && setUpSearch(countries, texts);
  if (search) views.search = search.show;
  for (const el of document.querySelectorAll("[data-needs]")) el.hidden = !views[el.dataset.needs];
  $("start-search").addEventListener("submit", event => {
    event.preventDefault();
    search.open($("start-query").value);
  });
  fillMethod(data);

  const panel = setUpCountryPanel(countries, { ...data, onClose: () => back(), onSearch: slug => search.open("", slug) });
  back = startRouter({ slugs: countries.map(c => slugify(c.country)), views, openCountry: panel.open, closeCountry: panel.close });
  document.querySelector(".skip").onclick = event => {
    event.preventDefault();
    document.querySelector("[data-view]:not([hidden]) h1").focus();
  };
}

try {
  const names = ["countries", "shapes", "context", "texts", "changes", "topics", "commitments", "ai-laws"];
  const loaded = await Promise.all(names.map(name => load(name, !["countries", "shapes"].includes(name))));
  const data = Object.fromEntries(names.map((name, i) => [name, loaded[i]]));
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready(saved => start(data, saved));
  else start(data, hot?.data);
} catch (error) {
  $("headline").textContent = "The country list could not be loaded. Reload the page to try again.";
  console.error(error);
}
