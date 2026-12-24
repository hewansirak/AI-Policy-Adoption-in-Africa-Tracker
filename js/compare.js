// Two or three countries side by side.
import { AGREEMENTS, AI_LAWS, CONVENTION, FIGURES, LAWS, LEVELS } from "./config.js";
import { escapeHtml, formatDate, formatPeople, linkify, plural, safeLink, slugify } from "./format.js";
import { splitSlugs } from "./router.js";
import { $, countryButton, documentTitle, isUnverified, statusChip, topicEntry } from "./ui.js";

const PICKERS = ["compare-1", "compare-2", "compare-3"];
// A third country makes the comparison too long to start with on a phone.
const DEFAULTS = matchMedia("(max-width: 720px)").matches ? ["kenya", "nigeria"] : ["kenya", "nigeria", "rwanda"];
const soft = text => `<span class="soft">${text}</span>`;

const ROWS = [
  ["Status", c => statusChip(c.status)],
  ["Document", c => documentTitle(c) || soft("None found")],
  ["What happened", c => linkify(c.event)],
  ["Latest date", c => formatDate(c.key_date) || soft("None found")],
  ["Policy text", c => (safeLink(c.policy_text_url) ? `<a href="${safeLink(c.policy_text_url)}">${escapeHtml(c.text?.kind || "Open the text")}</a>` : soft("None found"))],
  ["Checked", c => (isUnverified(c) ? "Not yet verified" : escapeHtml(c.check_level))],
  ["Good to know", c => linkify(c.notes) || soft("Nothing to add")],
];
const AI_RULE = ["AI bills and laws", c => (c.ai_laws.length ? c.ai_laws.map(l => `${escapeHtml(l.name)}<br>${soft(AI_LAWS[l.stage].name)}`).join("<br>") : soft(AI_LAWS.none.name))];
const RULES = [
  ["Data protection law", c => `${LAWS[c.data_law]}${c.data_law_name ? `<br>${soft(escapeHtml(c.data_law_name))}` : ""}`],
  ["African Union data convention", c => CONVENTION[c.malabo]],
  ...AGREEMENTS.map(a => [a.name, c => (c[a.id] ? a.yes : soft(a.no))]),
];
const NUMBERS = [
  ["Population", c => (c.population ? `${formatPeople(c.population)} in ${c.population_year}` : soft("No figure"))],
  ["Internet use", c => (c.internet === null ? soft("No figure") : `${Math.round(c.internet)}% of people in ${c.internet_year}`)],
  ...FIGURES.map(f => [f.name, c => (c[f.id] == null ? soft("No figure") : `${f.say(c[f.id])} in ${c[`${f.id}_year`]}`)]),
];

function topicCell(country, topic, topics) {
  const entry = topics.policies[country.country]?.entries[topic.id];
  if (!entry) return soft("No policy text read");
  return entry.level === "none" ? soft(LEVELS.none.name) : topicEntry(entry, country);
}

/** Returns "show", which compares the countries named in the address. */
export function setUpCompare(countries, topics, commitments) {
  const slugs = countries.map(c => slugify(c.country));
  const names = countries.map(c => c.country).sort((a, b) => a.localeCompare(b, "en"));
  PICKERS.forEach((id, i) => {
    $(id).innerHTML = (i === 2 ? `<option value="">No third country</option>` : "") + names.map(n => `<option value="${slugify(n)}">${escapeHtml(n)}</option>`).join("");
  });

  const promised = c => {
    const count = commitments?.filter(x => x.country === c.country).length;
    return count ? `<a href="#commitments-${slugify(c.country)}">${plural(count, "commitment")}</a>` : soft("None listed");
  };

  const draw = chosen => {
    const line = ([label, cell]) =>
      `<tr><th scope="row">${escapeHtml(label)}</th>${chosen.map(c => `<td data-l="${escapeHtml(c.country)}"><div>${cell(c)}</div></td>`).join("")}</tr>`;
    const known = chosen.every(c => c.data_law);
    const parts = [
      ["The policy", [...ROWS, ...(commitments ? [["Commitments with a target date", promised]] : [])]],
      ["What each policy says", topics && chosen.some(c => topics.policies[c.country]) ? topics.topics.map(t => [t.name, c => topicCell(c, t, topics)]) : []],
      ["Laws and agreements", [...(chosen.every(c => c.ai_laws) ? [AI_RULE] : []), ...(known ? RULES : [])]],
      ["Country figures", known ? NUMBERS : []],
    ].filter(([, rows]) => rows.length);
    $("compare-table").innerHTML =
      `<thead><tr><td></td>${chosen.map(c => `<th scope="col">${countryButton(c.country)}</th>`).join("")}</tr></thead>${parts.map(([heading, rows]) =>
        `<tbody><tr class="part"><th colspan="${chosen.length + 1}" scope="colgroup">${heading}</th></tr>${rows.map(line).join("")}</tbody>`).join("")}`;
  };

  PICKERS.forEach(id => $(id).addEventListener("input", () => {
    location.hash = `compare-${[...new Set(PICKERS.map(p => $(p).value).filter(Boolean))].join("-")}`;
  }));

  return details => {
    const named = splitSlugs(details, slugs).slice(0, 3);
    // One country alone is compared with the first ones on the default list.
    const chosen = named.length > 1 ? named : [...new Set([...named, ...DEFAULTS])].slice(0, named.length ? 2 : 3);
    PICKERS.forEach((id, i) => ($(id).value = chosen[i] || ""));
    draw(chosen.map(s => countries[slugs.indexOf(s)]));
  };
}
