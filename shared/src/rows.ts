// The rows of the CSV files.
import { AI_LAWS, LEVELS, RESULTS } from "./config.js";
import { resultOf } from "./dates.js";
import type { CsvRow } from "./format.js";
import type { AiLaw, Commitment, Country, CountryRecord, Topics } from "./types.js";

export const countryRows = (countries: Country[]): CsvRow[] =>
  countries.map(({ text, ai_laws: _laws, ai_stage, slug: _slug, ...c }) => ({ ...c, text_kind: text?.kind, ai_law_stage: AI_LAWS[ai_stage].name }));

export const aiLawRows = (laws: AiLaw[]): CsvRow[] => laws.map(l => ({
  country: l.country, name: l.name, stage: AI_LAWS[l.stage].name, date: l.date, what_was_found: l.text, sources: l.sources.map(s => s.url).join(" "), last_checked: l.last_checked,
}));

const textOf = (name: string, countries: CountryRecord[]) => countries.find(c => c.country === name)?.policy_text_url;

export const topicRows = ({ topics, policies }: Topics, countries: CountryRecord[]): CsvRow[] =>
  Object.entries(policies).flatMap(([name, policy]) => topics.map(t => {
    const entry = policy.entries[t.id];
    return {
      country: name, topic: t.name, level: entry && LEVELS[entry.level].name, summary: entry?.text, page: entry?.page, original_words: entry?.quote?.join(" … "),
      reported_elsewhere: entry?.reported?.text, reported_url: entry?.reported?.url, policy_text_url: textOf(name, countries),
    };
  }));

export const commitmentRows = (commitments: Commitment[], { topics }: Topics, countries: CountryRecord[], day: string): CsvRow[] => commitments.map(c => ({
  country: c.country, commitment: c.commitment, topic: topics.find(t => t.id === c.topic)?.name, due: c.due, due_in_policy: c.due_text,
  result: RESULTS[resultOf(c, day)].name, what_was_found: c.found, evidence: c.evidence?.map(e => e.url).join(" "), page: c.page, original_words: c.quote.join(" … "),
  policy_text_url: textOf(c.country, countries), last_checked: c.last_checked,
}));
