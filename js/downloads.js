// The data as CSV files.
import { AI_LAWS, LEVELS, RESULTS } from "./config.js";
import { toCsv } from "./format.js";
import { resultOf } from "./dates.js";
import { flash } from "./ui.js";

export const countryRows = countries => countries.map(({ text, ai_laws, ai_stage, ...c }) => ({ ...c, text_kind: text?.kind, ai_law_stage: AI_LAWS[ai_stage]?.name }));

export const aiLawRows = laws => laws.map(l => ({
  country: l.country, name: l.name, stage: AI_LAWS[l.stage].name, date: l.date, what_was_found: l.text, sources: l.sources.map(s => s.url).join(" "), last_checked: l.last_checked,
}));

export const topicRows = ({ topics, policies }, countries) => Object.entries(policies).flatMap(([name, policy]) =>
  topics.map(t => {
    const entry = policy.entries[t.id];
    return {
      country: name, topic: t.name, level: LEVELS[entry.level].name, summary: entry.text, page: entry.page, original_words: entry.quote?.join(" … "),
      reported_elsewhere: entry.reported?.text, reported_url: entry.reported?.url, policy_text_url: countries.find(c => c.country === name).policy_text_url,
    };
  }));

export const commitmentRows = (commitments, topics, countries, day) => commitments.map(c => ({
  country: c.country, commitment: c.commitment, topic: topics.topics.find(t => t.id === c.topic).name, due: c.due, due_in_policy: c.due_text,
  result: RESULTS[resultOf(c, day)].name, what_was_found: c.found, evidence: c.evidence?.map(e => e.url).join(" "), page: c.page, original_words: c.quote.join(" … "),
  policy_text_url: countries.find(x => x.country === c.country).policy_text_url, last_checked: c.last_checked,
}));

/** Saves a file. On claude.ai the viewer does it, and elsewhere the browser does. */
async function findSaver() {
  if (window.claude?.use) {
    const downloads = await window.claude.use("downloads").catch(() => null);
    return downloads && ((filename, data) => downloads.save({ filename, data }));
  }
  return async (filename, data) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
}
let saver;

/** Shows a download button if files can be saved here. "getRows" runs when the button is pressed. */
export async function offerCsv(button, filename, getRows) {
  const save = await (saver ??= findSaver());
  if (!save) return;
  button.hidden = false;
  // The first character tells Excel that the file has accents.
  button.onclick = () => save(filename, `\ufeff${toCsv(getRows())}`).catch(() => flash(button, "File was not saved"));
}
