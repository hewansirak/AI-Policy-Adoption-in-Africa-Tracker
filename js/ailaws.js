// Laws, bills and plans for laws about AI, from data/ai-laws.json.
import { AI_LAWS } from "./config.js";
import { escapeHtml, formatDate, safeLink } from "./format.js";

const STAGES = Object.keys(AI_LAWS);

/** Adds each country's own bills and laws, furthest first, and the stage of the first one. */
export const withAiLaws = (countries, laws) => (!laws ? countries : countries.map(c => {
  const own = laws.filter(l => l.country === c.country).sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage));
  return { ...c, ai_laws: own, ai_stage: own[0]?.stage || "none" };
}));

/** The bills and laws of one country, as a list for its panel. */
export const aiLawList = laws => `<ul class="own">${laws.map(l => `
  <li><b>${escapeHtml(l.name)}</b>
    <p class="soft">${AI_LAWS[l.stage].name}, ${formatDate(l.date)}</p>
    <p>${escapeHtml(l.text)} ${l.sources.map(s => `<a href="${safeLink(s.url)}">${escapeHtml(s.title)}</a>`).join(", ")}</p></li>`).join("")}</ul>`;
