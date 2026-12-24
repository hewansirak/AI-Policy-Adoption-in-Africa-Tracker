// Commitments with a target date, and what public sources show about them.
import { RESULTS } from "./config.js";
import { dueBy, lastDay, resultOf } from "./dates.js";
import { escapeHtml, formatDate, listWords, pageLink, plural, safeLink, slugify } from "./format.js";
import { commitmentRows, offerCsv } from "./downloads.js";
import { $, addOptions, countryButton, mark, originalWords } from "./ui.js";

/** What was found about a commitment, with links to the evidence. */
export function resultText(c, day) {
  const evidence = (c.evidence || []).map(e => `<a href="${safeLink(e.url)}">${escapeHtml(e.title)}</a>`);
  const { name, mark: kind } = RESULTS[resultOf(c, day)];
  return `<span class="level">${mark(kind)}<b>${name}</b></span>
    ${c.found ? `<p>${escapeHtml(c.found)}</p>` : ""}${evidence.length ? `<p class="small">${evidence.join(", ")}</p>` : ""}`;
}

/** Returns "show", which lists the commitments of one country, or of all of them. */
export function setUpCommitments(countries, topics, commitments, day) {
  const country = name => countries.find(c => c.country === name);
  const sorted = [...commitments].sort((a, b) => lastDay(a.due).localeCompare(lastDay(b.due)) || a.country.localeCompare(b.country, "en"));
  const names = [...new Set(commitments.map(c => c.country))].sort((a, b) => a.localeCompare(b, "en"));
  const others = Object.keys(topics.policies).filter(n => !names.includes(n)).sort((a, b) => a.localeCompare(b, "en"));
  const years = sorted.map(c => Number(c.due.slice(0, 4)));
  const count = (...results) => commitments.filter(c => results.includes(resultOf(c, day))).length;
  const ahead = count("notdue"), found = count("done", "partly"), thisYear = day.slice(0, 4);

  $("commitments-title").textContent = `${commitments.length} commitments with a target date, from ${names.length} policies`;
  $("commitments-lead").textContent = `${ahead} are still ahead. For ${found} of the ${commitments.length - ahead} whose date has passed, public sources show progress. An empty square only means that nothing public was found.`;
  $("commitments-others").textContent = `This is a selection. It lists commitments with both a result that can be checked and a date. None were found in the texts from ${listWords(others)}.`;
  addOptions("commitment-country", names.map(n => ({ value: slugify(n), name: `${n} (${commitments.filter(c => c.country === n).length})` })));
  addOptions("commitment-result", Object.entries(RESULTS).filter(([id]) => commitments.some(c => resultOf(c, day) === id)).map(([value, { name }]) => ({ value, name })));

  const item = c => `
    <li><div>${countryButton(c.country)}<p class="small soft">${escapeHtml(topics.topics.find(t => t.id === c.topic).name)}</p></div>
    <div><h3>${escapeHtml(c.commitment)}</h3><p>Target: ${dueBy(c.due)}. <span class="soft">In the policy: ${escapeHtml(c.due_text[0].toLowerCase() + c.due_text.slice(1))}, <a href="${pageLink(country(c.country).policy_text_url, c.page)}">page ${c.page}</a>.</span></p>
    ${originalWords(c.quote, country(c.country).text?.language)}</div>
    <div>${resultText(c, day)}</div></li>`;

  const draw = () => {
    const from = $("commitment-country").value, result = $("commitment-result").value;
    const shown = sorted.filter(c => (!from || slugify(c.country) === from) && (!result || resultOf(c, day) === result));
    const inYear = year => shown.filter(c => c.due.startsWith(year));
    const first = Math.min(...years), last = Math.max(...years);

    $("commitment-years").innerHTML = Array.from({ length: last - first + 1 }, (_, i) => String(first + i)).map(year => {
      const list = inYear(year), now = year === thisYear;
      const marks = `<span class="marks">${list.map(c => mark(RESULTS[resultOf(c, day)].mark)).join("")}</span><span class="year"><span class="century">${year.slice(0, 2)}</span>${year.slice(2)}</span>`;
      return `<li${now ? ` class="now"` : ""}>${list.length ? `<button data-year="${year}" aria-label="${year}: ${plural(list.length, "commitment")}">${marks}</button>` : `<div>${marks}</div>`}</li>`;
    }).join("");
    $("commitment-count").textContent = shown.length === commitments.length ? `All ${commitments.length} commitments` : `${shown.length} of ${commitments.length} commitments`;
    $("commitment-none").hidden = shown.length > 0;
    // This year and later come first. Earlier years follow, newest first.
    const listed = [...new Set(shown.map(c => c.due.slice(0, 4)))];
    const inOrder = [...listed.filter(y => y >= thisYear), ...listed.filter(y => y < thisYear).reverse()];
    $("commitment-list").innerHTML = inOrder.map(year =>
      `<h2 id="due-${year}" tabindex="-1">Planned for ${year}</h2><ul class="commitments">${inYear(year).map(item).join("")}</ul>`).join("");
  };

  $("commitment-country").addEventListener("input", event => {
    location.hash = `commitments${event.target.value ? `-${event.target.value}` : ""}`;
  });
  $("commitment-result").addEventListener("input", draw);
  $("commitment-years").addEventListener("click", event => {
    const year = event.target.closest("button")?.dataset.year;
    if (!year) return;
    $(`due-${year}`).scrollIntoView();
    $(`due-${year}`).focus({ preventScroll: true });
  });
  offerCsv($("commitment-download"), "african-ai-commitments.csv", () => commitmentRows(sorted, topics, countries, day));

  return details => {
    $("commitment-country").value = names.some(n => slugify(n) === details) ? details : "";
    draw();
  };
}
