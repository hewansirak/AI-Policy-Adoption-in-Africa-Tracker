import { STAGES } from "./config.js";
import { slugify } from "./format.js";
import type { AiLaw, Context, Country, CountryRecord, MapFacts, PolicyText } from "./types.js";

/** The bills and laws of one country, furthest first. */
export const ownLaws = (country: string, laws: AiLaw[]) =>
  laws.filter(l => l.country === country).sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage));

interface Files {
  records: CountryRecord[];
  context: Context[];
  texts: PolicyText[];
  aiLaws: AiLaw[];
}

/** Puts together everything the files say about each country. */
export function joinCountries({ records, context, texts, aiLaws }: Files): Country[] {
  return records.map(record => {
    const more = context.find(c => c.country === record.country);
    if (!more) throw new Error(`${record.country} is missing from context.json`);
    const own = ownLaws(record.country, aiLaws);
    return { ...more, ...record, slug: slugify(record.country), text: texts.find(t => t.country === record.country), ai_laws: own, ai_stage: own[0]?.stage ?? "none" };
  });
}

/** Leaves out everything the map does not need, so the page stays small. */
export const mapFacts = ({ country, slug, status, ai_stage, data_law, malabo, internet, internet_year, electricity, electricity_year, kigali, delhi, waico }: Country): MapFacts =>
  ({ country, slug, status, ai_stage, data_law, malabo, internet, internet_year, electricity, electricity_year, kigali, delhi, waico });
