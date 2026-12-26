// Checks the data before it goes online. Run: npm run check
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import {
  AGREEMENTS, AI_LAWS, CHECKS, CONVENTION, FIGURES, KINDS, lastDay, LAWS, LEVELS, RESULTS, resultOf, STATUSES, today,
  type AiLaw, type AiLawStage, type Change, type Commitment, type Context, type CountryRecord, type PolicyText, type Shape, type Topics,
} from "@tracker/shared";

/** Every file in data/. Each policy text comes with its pages. */
export interface Data {
  countries: CountryRecord[];
  shapes: Shape[];
  context: Context[];
  changes: Change[];
  topics: Topics;
  commitments: Commitment[];
  "ai-laws": AiLaw[];
  texts: (PolicyText & { content?: string[] })[];
}

type Report = (where: string, problem: string) => void;

const isDate = (text: string) => /^\d{4}(-\d\d(-\d\d)?)?$/.test(text) && !Number.isNaN(Date.parse(text));
const isFullDate = (text: string) => isDate(text) && text.length === 10;
const isLink = (text: string) => /^https:\/\/\S+$/.test(text);
const isShare = (number: number) => number >= 0 && number <= 100;

function checkCountries({ countries, shapes, changes }: Data, report: Report) {
  const names = countries.map(c => c.country);
  if (countries.length !== 55) report("Countries", `expected 55, found ${countries.length}`);
  if (new Set(names).size !== names.length) report("Countries", "one appears twice");

  for (const c of countries) {
    const bad = (text: string) => report(c.country, text);
    if (!shapes.some(s => s.name === c.country)) bad("not on the map");
    if (!STATUSES.some(s => s.name === c.status)) bad(`unknown status "${c.status}"`);
    if (!CHECKS.some(k => k.name === c.check_level)) bad(`unknown check level "${c.check_level}"`);
    if (!c.event) bad("does not say what happened");
    if (!isLink(c.source_url)) bad("no https source link");
    if (c.policy_text_url && !isLink(c.policy_text_url)) bad("policy link is not https");
    if (!isFullDate(c.last_checked)) bad("no last-checked date");
    if (c.second_check !== "" && !isFullDate(c.second_check)) bad("second check must be a full date, or empty until it is done");
    if (c.key_date && !isDate(c.key_date)) bad("key date is not YYYY, YYYY-MM or YYYY-MM-DD");
    if (c.key_date.length === 10 && c.key_date > c.last_checked) bad("key date is after the last check");
    if (c.status === "Published" && !c.policy_text_url) bad("published, but no link to the text");
    if (c.status !== "None found" && !c.title) bad("no document title");
    if (c.trackers_disagree === "Yes" && !c.notes) bad("sources disagree, but no note says how");
  }
  for (const c of changes) {
    if (!isDate(c.date) || !c.text || !isLink(c.source_url)) report(c.country, "a recent change needs a date, text and source");
  }
}

function checkContext({ countries, context }: Data, report: Report) {
  for (const { country } of countries) {
    const c = context.find(x => x.country === country);
    if (!c) { report(country, "no figures in context.json"); continue; }
    // A figure may be missing altogether, as it is where the World Bank publishes none.
    if (c.population !== null && !(c.population > 0 && Number(c.population_year) > 2000)) report(country, "no population or year");
    if (c.internet !== null && !(isShare(c.internet) && Number(c.internet_year) > 2000)) report(country, "no internet use or year");
    for (const { id } of FIGURES) {
      const value = c[id];
      if (value !== null && !(value >= 0 && Number(c[`${id}_year`]) > 2000)) report(country, `bad figure or year for ${id}`);
    }
    for (const { id } of AGREEMENTS) if (typeof c[id] !== "boolean") report(country, `${id} must be true or false`);
    if (!LAWS[c.data_law]) report(country, `unknown data law status "${c.data_law}"`);
    if (c.data_law !== "none" && (!c.data_law_name || !isLink(c.data_law_url))) report(country, "a data law or bill needs a name and a link");
    if (!CONVENTION[c.malabo]) report(country, `unknown convention status "${c.malabo}"`);
  }
}

function checkTexts({ countries, texts }: Data, report: Report) {
  for (const c of countries) {
    const text = texts.find(t => t.country === c.country);
    if (Boolean(c.policy_text_url) !== Boolean(text)) report(c.country, "a policy link needs a text in texts.json, and the other way round");
    if (!text) continue;
    if (!KINDS[text.kind]) report(c.country, `unknown kind of text "${text.kind}"`);
    if (text.content?.length !== text.pages) report(c.country, "the number of pages in texts.json does not match its text");
  }
}

/** A quote must be on the page it names, word for word. */
function checkQuote({ quote, page }: { quote?: string[]; page?: number }, text: Data["texts"][number] | undefined, bad: (problem: string) => void) {
  if (!page || page < 1) return bad("needs a page number");
  if (!quote?.length) return bad("needs the original words");
  for (const part of quote) if (!text?.content?.[page - 1]?.includes(part)) bad(`"${part.slice(0, 40)}" is not on page ${page}`);
}

function checkTopics({ topics, texts }: Data, report: Report) {
  for (const [name, policy] of Object.entries(topics.policies)) {
    const text = texts.find(t => t.country === name);
    if (!text) report(name, "topics, but no policy text");
    for (const t of topics.topics) {
      const entry = policy.entries[t.id], bad = (problem: string) => report(name, `topic "${t.name}" ${problem}`);
      if (!entry || !LEVELS[entry.level]) { bad("has no level"); continue; }
      if (entry.level === "none") continue;
      if (!entry.text) bad("has no summary");
      if (entry.reported && !isLink(entry.reported.url)) bad("needs a link for the news report");
      checkQuote(entry, text, bad);
    }
  }
}

function checkCommitments({ commitments, topics, texts }: Data, report: Report) {
  if (new Set(commitments.map(c => c.id)).size !== commitments.length) report("Commitments", "an id appears twice");
  for (const c of commitments) {
    const bad = (text: string) => report(c.country, `commitment "${c.id}" ${text}`);
    if (!topics.topics.some(t => t.id === c.topic)) bad("has an unknown topic");
    if (!c.commitment || !c.due_text) bad("needs a commitment and the policy's own deadline");
    if (!RESULTS[c.result]) bad(`has an unknown result "${c.result}"`);
    if (!isDate(c.due) || !isFullDate(c.last_checked)) { bad("needs a due date and a last-checked date"); continue; }
    if ((c.result === "notdue") !== (lastDay(c.due) >= c.last_checked)) bad("has a result that does not fit its due date");
    if (["done", "partly"].includes(c.result) && !(c.found && c.evidence?.length)) bad("needs evidence");
    if (c.evidence?.some(e => !e.title || !isLink(e.url))) bad("has evidence without a title or link");
    checkQuote(c, texts.find(t => t.country === c.country), bad);
  }
}

function checkAiLaws({ countries, "ai-laws": laws }: Data, report: Report) {
  for (const l of laws) {
    const bad = (text: string) => report(l.country, `AI bill or law "${l.name}" ${text}`);
    if (!countries.some(c => c.country === l.country)) bad("is for an unknown country");
    if (!AI_LAWS[l.stage] || (l.stage as AiLawStage) === "none") bad(`has an unknown stage "${l.stage}"`);
    if (!l.name || !l.text) bad("needs a name and what was found");
    if (!isDate(l.date) || !isFullDate(l.last_checked) || l.date > l.last_checked) bad("needs a date that is not after the last check");
    if (!l.sources?.length || l.sources.some(s => !s.title || !isLink(s.url))) bad("needs a source with a title and link");
  }
}

/** Returns a list of problems. An empty list means the data is fine. */
export function findProblems(data: Data): string[] {
  const problems: string[] = [];
  const report: Report = (where, problem) => { problems.push(`${where}: ${problem}`); };
  checkCountries(data, report);
  checkContext(data, report);
  checkTexts(data, report);
  checkTopics(data, report);
  checkCommitments(data, report);
  checkAiLaws(data, report);
  return problems;
}

/** Commitments whose date has passed since the last check, so someone needs to look for a result. */
export const toCheckAgain = ({ commitments }: Pick<Data, "commitments">, day = today()) => commitments.filter(c => resultOf(c, day) === "unchecked");

export function readData(): Data {
  const read = <T>(name: string) => JSON.parse(fs.readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")) as T;
  return {
    countries: read("countries"), shapes: read("shapes"), context: read("context"), changes: read("changes"),
    topics: read("topics"), commitments: read("commitments"), "ai-laws": read("ai-laws"),
    texts: read<PolicyText[]>("texts").map(t => ({ ...t, content: read<string[]>(`text/${t.id}`) })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = readData(), problems = findProblems(data), again = toCheckAgain(data);
  console.log(problems.length ? problems.join("\n") : `All ${data.countries.length} countries, ${data.commitments.length} commitments, ${data["ai-laws"].length} AI bills and laws and ${data.texts.length} texts pass.`);
  if (again.length) console.log(`\nNow due, please check again:\n${again.map(c => `- ${c.country}: ${c.commitment} (${c.due})`).join("\n")}`);
  process.exitCode = problems.length ? 1 : 0;
}
