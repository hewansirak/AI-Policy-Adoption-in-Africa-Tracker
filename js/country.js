// The panel with everything about one country. Its address is #country-name.
import { AGREEMENTS, AI_LAWS, CHECKS, CONVENTION, CONVENTION_LIST, FIGURES, KINDS, LAWS, LEVELS, SITE_URL } from "./config.js";
import { aiLawList } from "./ailaws.js";
import { dueBy } from "./dates.js";
import { citation, escapeHtml, formatDate, formatPeople, linkify, pageLink, safeLink, slugify } from "./format.js";
import { resultText } from "./commitments.js";
import { $, copy, documentTitle, isUnverified, originalWords, statusChip, topicEntry } from "./ui.js";

const part = (heading, body) => (body ? `<div><h3>${heading}</h3><p>${body}</p></div>` : "");

const section = (id, heading, body) => (body ? `<section id="part-${id}" tabindex="-1"><h3 class="big">${heading}</h3>${body}</section>` : "");
const fact = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
const inYear = year => ` <span class="soft">(${year})</span>`;

function rules(c) {
  const aiLaws = c.ai_laws?.length ? aiLawList(c.ai_laws) : "";
  if (!c.data_law) return aiLaws;
  const name = escapeHtml(c.data_law_name), link = safeLink(c.data_law_url);
  const law = name ? (link ? `<a href="${link}">${name}</a>` : name) : LAWS[c.data_law];
  return `${aiLaws}<dl class="facts">
    ${c.ai_laws && !aiLaws ? fact("AI bills and laws", AI_LAWS.none.name) : ""}
    ${fact("Data protection law", `${law}${c.data_law_authority ? `<br><span class="soft">${escapeHtml(c.data_law_authority)}</span>` : ""}`)}
    ${fact("African Union data convention", `${CONVENTION[c.malabo]}${c.malabo_date ? inYear(formatDate(c.malabo_date)) : ""}<br><span class="soft">African Union list of ${formatDate(CONVENTION_LIST)}</span>`)}
    ${AGREEMENTS.map(a => fact(a.name, c[a.id] ? a.yes : a.no)).join("")}
  </dl>`;
}

function figures(c) {
  if (!c.data_law) return "";
  const shown = [
    ["Population", c.population && formatPeople(c.population) + inYear(c.population_year)],
    ["Internet use", c.internet !== null && `${Math.round(c.internet)}% of people${inYear(c.internet_year)}`],
    ...FIGURES.map(f => [f.name, c[f.id] !== null && f.say(c[f.id]) + inYear(c[`${f.id}_year`])]),
  ];
  if (!shown.some(([, value]) => value)) return `<p>The World Bank, the source used for these figures, has none for this country.</p>`;
  return `<dl class="facts small-facts">${shown.map(([name, value]) => fact(name, value || "No figure")).join("")}</dl>
    <p class="small soft">World Bank, latest year for each figure. <a href="#method">Sources and notes</a></p>`;
}

function promises(country, commitments, day) {
  const own = commitments?.filter(c => c.country === country.country) || [];
  if (!own.length) return "";
  return `<ul class="own">${own.map(c => `
    <li><b>${escapeHtml(c.commitment)}</b><p class="soft">Target: ${dueBy(c.due)}, <a href="${pageLink(country.policy_text_url, c.page)}">page ${c.page}</a></p>${resultText(c, day)}
    ${originalWords(c.quote, country.text?.language)}</li>`).join("")}</ul>`;
}

function coverage(country, topics) {
  const policy = topics?.policies[country.country];
  if (!policy) return "";
  const rows = topics.topics.map(t => {
    const entry = policy.entries[t.id];
    return `<dt>${escapeHtml(t.name)}</dt><dd>${entry.level === "none" ? `<span class="soft">${LEVELS.none.name}</span>` : topicEntry(entry, country)}</dd>`;
  });
  return `${policy.note ? `<p class="soft">${escapeHtml(policy.note)}</p>` : ""}<dl class="covers">${rows.join("")}</dl>`;
}

/** Returns "open" and "close" for the router. "open" gives back the country's name. "onClose" runs when a person closes the panel. */
export function setUpCountryPanel(countries, { topics, commitments, day, onClose, onSearch }) {
  const dialog = $("country");
  let opener = null, shown = "";

  const open = slug => {
    const country = countries.find(c => slugify(c.country) === slug);
    const text = safeLink(country.policy_text_url), source = safeLink(country.source_url);
    const kind = KINDS[country.text?.kind];
    const checked = kind?.checked || CHECKS.find(c => c.name === country.check_level).meaning;
    const parts = [
      ["commitments", "Commitments", promises(country, commitments, day)],
      ["topics", "What the policy says", coverage(country, topics)],
      ["rules", "Laws and agreements", rules(country)],
      ["figures", "Country figures", figures(country)],
    ].filter(([, , body]) => body);
    shown = slug;
    dialog.innerHTML = `
      <div class="dialog-head"><div><h2 id="country-name">${escapeHtml(country.country)}</h2>${statusChip(country.status)}</div><button class="button" id="close">Close</button>
        ${parts.length > 2 ? `<div class="jumps" role="group" aria-label="Go to a part">${parts.map(([id, heading]) => `<button data-part="${id}">${heading}</button>`).join("")}</div>` : ""}</div>
      <div class="dialog-body">
        ${part("Document", documentTitle(country))}
        <div class="links">${text ? `<a class="main" href="${text}">${kind?.read || "Read the text"}</a>` : ""}${country.text ? `<button class="button" id="search-this">Search inside it</button>` : ""}${
          source && source !== text ? `<a href="${source}">Open the source</a>` : ""}</div>
        ${part("What happened", linkify(country.event))}
        ${part("Latest key date", formatDate(country.key_date))}
        ${part("How it was checked", `${isUnverified(country) ? "Not yet verified. " : ""}${checked} Last checked ${formatDate(country.last_checked)}. ${country.second_check ? `Confirmed in a second check on ${formatDate(country.second_check)}.` : "The second check is still to come."}`)}
        ${part(country.trackers_disagree === "Yes" ? "Where sources disagree" : "Good to know", linkify(country.notes))}
        ${parts.map(p => section(...p)).join("")}
        <div class="links"><button class="button" id="cite">Copy citation</button><a href="#compare-${slug}">Compare with others</a></div>
      </div>`;
    $("close").onclick = () => dialog.close();
    $("cite").onclick = event => copy(event.currentTarget, citation(country, SITE_URL), "Citation copied");
    for (const button of dialog.querySelectorAll("[data-part]")) {
      button.onclick = () => {
        const target = $(`part-${button.dataset.part}`);
        target.focus({ preventScroll: true });
        // The top of the panel stays in place, so the part goes below it.
        dialog.scrollTo({ top: target.offsetTop - dialog.querySelector(".dialog-head").offsetHeight - 14 });
      };
    }
    if (country.text) $("search-this").onclick = () => onSearch(slug);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return country.country;
  };

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-country]");
    if (!button) return;
    opener = button;
    location.hash = button.dataset.country;
  });
  $("map").addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && event.target.dataset.country) {
      event.preventDefault();
      event.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    // If the address already names something else, such as the comparison or another country, the router is showing it.
    if (dialog.open || location.hash.slice(1) !== shown) return;
    onClose();
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  return { open, close: () => dialog.open && dialog.close() };
}
