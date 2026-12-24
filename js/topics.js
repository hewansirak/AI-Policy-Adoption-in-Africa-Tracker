// "What do the policies say about...": a grid of every topic and policy, and one topic in full.
import { LEVELS } from "./config.js";
import { escapeHtml, slugify } from "./format.js";
import { $, countryButton, mark, topicEntry } from "./ui.js";

const ORDER = Object.keys(LEVELS);

/** Returns "show", which opens a topic by its id. */
export function setUpTopics(countries, topics) {
  const names = Object.keys(topics.policies).sort((a, b) => a.localeCompare(b, "en"));
  const country = name => countries.find(c => c.country === name);
  const entry = (name, id) => topics.policies[name].entries[id];
  const plans = id => names.filter(n => entry(n, id).level === "plan").length;
  let current = "", wanted = null;

  $("topics-title").textContent = `What ${names.length} policies say, topic by topic`;
  $("topic-grid").innerHTML = `
    <thead><tr><td></td>${names.map(n => `<th scope="col"><span>${escapeHtml(n)}</span></th>`).join("")}<td></td></tr></thead>
    <tbody>${topics.topics.map(t => `
      <tr data-topic="${t.id}"><th scope="row"><button aria-pressed="false">${escapeHtml(t.name)}</button></th>
      ${names.map(n => {
        const { name, mark: kind } = LEVELS[entry(n, t.id).level];
        return `<td data-policy="${slugify(n)}">${mark(kind, `${n}: ${name.toLowerCase()}`)}<span class="sr">${name}</span></td>`;
      }).join("")}
      <td class="total" title="Policies that set out action">${plans(t.id)}</td></tr>`).join("")}</tbody>`;

  const show = id => {
    const topic = topics.topics.find(t => t.id === id) || topics.topics[0];
    if (topic.id !== current) {
      current = topic.id;
      for (const row of $("topic-grid").querySelectorAll("tbody tr")) {
        const chosen = row.dataset.topic === current;
        row.classList.toggle("chosen", chosen);
        row.querySelector("button").setAttribute("aria-pressed", chosen);
      }
      const sorted = [...names].sort((a, b) => ORDER.indexOf(entry(a, current).level) - ORDER.indexOf(entry(b, current).level));
      $("topic-panel").innerHTML = `
        <h2 tabindex="-1">${escapeHtml(topic.question)}</h2>
        <p class="soft">${plans(current)} of ${names.length} policies set out action.</p>
        <ul>${sorted.map(name => {
          const { note } = topics.policies[name], found = entry(name, current), { name: label, mark: kind } = LEVELS[found.level];
          return `<li id="topic-${slugify(name)}"><div>${countryButton(name)}<span class="level small soft">${mark(kind)}${label}</span></div>
            ${found.level === "none" ? (note ? `<p>${escapeHtml(note)}</p>` : "") : topicEntry(found, country(name))}</li>`;
        }).join("")}</ul>`;
    }
    // After a click in the grid, move to the answer. "wanted" is a policy, or "" for the top of the topic.
    if (wanted === null) return;
    const place = wanted ? $(`topic-${wanted}`) : $("topic-panel").querySelector("h2");
    const besideGrid = matchMedia("(min-width: 1001px)").matches;
    if (wanted || !besideGrid) place.scrollIntoView({ block: wanted ? "center" : "start" });
    if (wanted) place.animate?.([{ background: "var(--hover)" }, { background: "transparent" }], 1800);
    wanted = null;
  };

  $("topic-grid").addEventListener("click", event => {
    const row = event.target.closest("[data-topic]");
    if (!row) return;
    wanted = event.target.closest("[data-policy]")?.dataset.policy || "";
    const address = `topics-${row.dataset.topic}`;
    if (location.hash === `#${address}`) show(row.dataset.topic);
    else location.hash = address;
  });
  return show;
}
