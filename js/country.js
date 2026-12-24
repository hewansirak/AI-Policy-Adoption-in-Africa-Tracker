// The panel with everything about one country. Its address is #country-name.
import { CHECKS, CONVENTION, KINDS, LAWS, LEVELS, SITE_URL } from "./config.js";
import { dueBy } from "./dates.js";
import { citation, escapeHtml, formatDate, formatPeople, linkify, pageLink, safeLink, slugify } from "./format.js";
import { resultText } from "./commitments.js";
import { TERRITORY } from "./territory.js";
import { $, copy, documentTitle, isUnverified, originalWords, statusChip, topicEntry } from "./ui.js";

const part = (heading, body) => (body ? `<div><h3>${heading}</h3><p>${body}</p></div>` : "");

function facts(c) {
  if (!c.data_law) return "";
  const name = escapeHtml(c.data_law_name), link = safeLink(c.data_law_url);
  const law = name ? (link ? `<a href="${link}">${name}</a>` : name) : LAWS[c.data_law];
  return `<dl class="facts">
    <div><dt>Population</dt><dd>${formatPeople(c.population)} <span class="soft">(${c.population_year})</span></dd></div>
    <div><dt>Internet use</dt><dd>${Math.round(c.internet)}% of people <span class="soft">(${c.internet_year})</span></dd></div>
    <div><dt>Data protection law</dt><dd>${law}${c.data_law_authority ? `<br><span class="soft">${escapeHtml(c.data_law_authority)}</span>` : ""}</dd></div>
    <div><dt>African Union data convention</dt><dd>${CONVENTION[c.malabo]}${c.malabo_date ? ` <span class="soft">(${formatDate(c.malabo_date)})</span>` : ""}</dd></div>
  </dl>`;
}

function promises(country, commitments, day) {
  const own = commitments?.filter(c => c.country === country.country) || [];
  if (!own.length) return "";
  return `<div><h3>Commitments with a target date</h3><ul class="own">${own.map(c => `
    <li><b>${escapeHtml(c.commitment)}</b><p class="soft">Target: ${dueBy(c.due)}, <a href="${pageLink(country.policy_text_url, c.page)}">page ${c.page}</a></p>${resultText(c, day)}
    ${originalWords(c.quote, country.text?.language)}</li>`).join("")}</ul></div>`;
}

function coverage(country, topics) {
  const policy = topics?.policies[country.country];
  if (!policy) return "";
  const rows = topics.topics.map(t => {
    const entry = policy.entries[t.id];
    return `<dt>${escapeHtml(t.name)}</dt><dd>${entry.level === "none" ? `<span class="soft">${LEVELS.none.name}</span>` : topicEntry(entry, country)}</dd>`;
  });
  return `<div><h3>What the policy says</h3>${policy.note ? `<p class="soft">${escapeHtml(policy.note)}</p>` : ""}<dl class="covers">${rows.join("")}</dl></div>`;
}

/** Returns "open" and "close" for the router. "open" gives back the country's name. "onClose" runs when a person closes the panel. */
export function setUpCountryPanel(countries, { topics, commitments, day, onClose, onSearch }) {
  const dialog = $("country");
  let opener = null, shown = "";

  const present = () => {
    $("close").onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };

  const openTerritory = () => {
    shown = TERRITORY.slug;
    dialog.innerHTML = `
      <div class="dialog-head"><div><h2 id="country-name">${TERRITORY.name}</h2></div><button class="button" id="close">Close</button></div>
      <div class="dialog-body">${TERRITORY.parts.map(([heading, body]) => part(heading, body)).join("")}</div>`;
    present();
    return TERRITORY.name;
  };

  const open = slug => {
    if (slug === TERRITORY.slug) return openTerritory();
    const country = countries.find(c => slugify(c.country) === slug);
    const text = safeLink(country.policy_text_url), source = safeLink(country.source_url);
    const kind = KINDS[country.text?.kind];
    const checked = kind?.checked || CHECKS.find(c => c.name === country.check_level).meaning;
    shown = slug;
    dialog.innerHTML = `
      <div class="dialog-head"><div><h2 id="country-name">${escapeHtml(country.country)}</h2>${statusChip(country.status)}</div><button class="button" id="close">Close</button></div>
      <div class="dialog-body">
        ${part("Document", documentTitle(country))}
        <div class="links">${text ? `<a class="main" href="${text}">${kind?.read || "Read the text"}</a>` : ""}${country.text ? `<button class="button" id="search-this">Search inside it</button>` : ""}${
          source && source !== text ? `<a href="${source}">Open the source</a>` : ""}</div>
        ${part("What happened", linkify(country.event))}
        ${part("Latest key date", formatDate(country.key_date))}
        ${part("How it was checked", `${isUnverified(country) ? "Not yet verified. " : ""}${checked} Last checked ${formatDate(country.last_checked)}.`)}
        ${part(country.trackers_disagree === "Yes" ? "Where sources disagree" : "Good to know", linkify(country.notes))}
        ${facts(country)}
        ${promises(country, commitments, day)}
        ${coverage(country, topics)}
        <div class="links"><button class="button" id="cite">Copy citation</button><a href="#compare-${slug}">Compare with others</a></div>
      </div>`;
    present();
    $("cite").onclick = event => copy(event.currentTarget, citation(country, SITE_URL), "Citation copied");
    if (country.text) $("search-this").onclick = () => onSearch(slug);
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
