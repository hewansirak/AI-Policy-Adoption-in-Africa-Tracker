// Settings, and the words the site uses for every label.
import type { AgreementId, AiLawStage, CheckLevel, Convention, DataLaw, FigureId, Level, MapFacts, Result, StatusName, TextKind } from "./types.js";

/** The colours of the map. Their values are set once, in the web app's theme. */
export type Colour = "s0" | "s1" | "s2" | "s3" | "s4" | "s5" | "s6";

export interface Group {
  name: string;
  colour: Colour;
}

/** A square for a level or a result. "later" is a dot, for things that are still ahead. */
export type MarkKind = "full" | "half" | "empty" | "later";

interface Meaning {
  name: string;
  meaning: string;
}

export const SITE_URL = "https://ai-policy-adoption-in-africa-tracke.vercel.app";

// Where people report mistakes.
export const CORRECTIONS_URL = "https://github.com/hewansirak/AI-Policy-Adoption-in-Africa-Tracker/issues";

// Statuses in order of progress. The names must match "status" in data/countries.json.
export const STATUSES: (Group & Meaning & { name: StatusName })[] = [
  { name: "Published", colour: "s1", meaning: "The final text is online, and the government approved, launched or posted it." },
  { name: "Launched, final text not found yet", colour: "s2", meaning: "The government presented or launched it, but the full final text was not found." },
  { name: "Awaiting final approval", colour: "s3", meaning: "Validated or complete, but the last approval step was not found." },
  { name: "Draft or in development", colour: "s4", meaning: "Being written, consulted on or planned." },
  { name: "Withdrawn", colour: "s5", meaning: "Formally pulled back." },
  { name: "None found", colour: "s6", meaning: "No national AI strategy or policy was found." },
];

// How a country was checked, strongest first. The names must match "check_level".
export const CHECKS: (Meaning & { name: CheckLevel; unverified?: boolean })[] = [
  { name: "Policy text opened", meaning: "The policy itself was opened, or the draft or summary that is online." },
  { name: "Government page opened", meaning: "A government page was opened, but not a policy text." },
  { name: "News, UN or OECD page opened", meaning: "The status rests on a news, UN or OECD page." },
  { name: "Other tracker only", meaning: "The status rests on another tracker.", unverified: true },
];

// Bills and laws about AI itself, furthest first. The keys must match "stage" in data/ai-laws.json.
export const AI_LAWS: Record<AiLawStage, Group & Meaning> = {
  law: { name: "Law in force", colour: "s1", meaning: "A law about AI was adopted and published." },
  bill: { name: "Bill or draft text", colour: "s2", meaning: "A text was submitted to parliament, approved by the cabinet, or published or presented as a draft." },
  planned: { name: "Planned or being written", colour: "s4", meaning: "The government, or the national AI policy, says that one is being prepared or will be." },
  none: { name: "None found", colour: "s6", meaning: "Nothing was found in public sources. That is not proof that nothing exists." },
};

// Data protection laws. The keys must match "data_law" in data/context.json.
export const LAWS: Record<DataLaw, string> = { law: "Law adopted", bill: "Bill or draft", none: "None found" };

// The African Union's data protection convention. The keys must match "malabo" in data/context.json.
export const CONVENTION: Record<Convention, string> = { ratified: "Ratified", signed: "Signed, not ratified", none: "Not on the list" };
export const CONVENTION_LIST = "2026-02-02";

const INTERNET: (Group & { from: number })[] = [
  { name: "80% or more", from: 80, colour: "s1" },
  { name: "60 to 79%", from: 60, colour: "s2" },
  { name: "40 to 59%", from: 40, colour: "s3" },
  { name: "20 to 39%", from: 20, colour: "s4" },
  { name: "Under 20%", from: 0, colour: "s6" },
  { name: "No figure", from: -1, colour: "s0" },
];

const three = (names: Record<string, string>): Group[] => Object.values(names).map((name, i) => ({ name, colour: (["s1", "s3", "s6"] as const)[i] ?? "s0" }));

// International AI texts and bodies. The ids are fields in data/context.json.
const PIB = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2231208&lang=1&reg=6";
export interface Agreement {
  id: AgreementId;
  name: string;
  short: string;
  yes: string;
  no: string;
  note: string;
  sources: [title: string, url: string][];
}

export const AGREEMENTS: Agreement[] = [
  { id: "kigali", name: "Africa Declaration on AI", short: "Africa AI Declaration", yes: "Listed as a signatory", no: "Not listed",
    note: "Signed in Kigali on 4 April 2025. This is the list of signatories printed with the declaration.",
    sources: [["The declaration", "https://cdn.prod.website-files.com/601987a724bdae251872ed2c/685038b76606772aa2b3f90e_Africa-Declaration-on-Artificial-Intelligence.pdf"]] },
  { id: "delhi", name: "New Delhi Declaration on AI Impact", short: "New Delhi Declaration", yes: "Endorsed", no: "Not listed",
    note: "Adopted in February 2026. This is the Indian government's list of endorsements as of 5 March 2026.",
    sources: [["Press Information Bureau of India", PIB]] },
  { id: "waico", name: "World AI Cooperation Organization", short: "WAICO signatories", yes: "Signed as a founding member", no: "No signature found",
    note: "WAICO, the World AI Cooperation Organization, is a China-led body whose founding agreement was opened for signature in July 2026. Signing is not ratification, and the list may be incomplete.",
    sources: [
      ["Signatures on 16 July", "https://lingua-sinica.org/dispatch/china-and-28-nations-establish-world-ai-cooperation-organization/"],
      ["Madagascar, 17 July", "https://assemblee-nationale.mg/textes/projet-de-loi-n442026-du-04-aout-2026-autorisant-ladhesion-de-la-republique-de-madagascar-a-lorganisation-mondiale-de-la-cooperation-en-matiere-dintelligence-artificielle-dite-omcia-ou-waico-shangai-chine-le-17-juillet-2026/"],
      ["Signatures on 31 July", "https://www.mfa.gov.cn/eng/xw/wjbxw/202608/t20260804_11998300.html"],
    ] },
];

// World Bank figures shown for each country. The ids are fields in data/context.json.
export const FIGURES: { id: FigureId; name: string; code: string; say: (value: number) => string }[] = [
  { id: "electricity", name: "Access to electricity", code: "EG.ELC.ACCS.ZS", say: v => `${Math.round(v)}% of people` },
  { id: "mobile", name: "Mobile subscriptions", code: "IT.CEL.SETS.P2", say: v => `${Math.round(v)} per 100 people` },
  { id: "broadband", name: "Fixed broadband", code: "IT.NET.BBND.P2", say: v => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} per 100 people` },
  { id: "literacy", name: "Adult literacy", code: "SE.ADT.LITR.ZS", say: v => `${Math.round(v)}% of adults` },
  { id: "tertiary", name: "Higher education enrolment", code: "SE.TER.ENRR", say: v => `${Math.round(v)}% (gross rate)` },
  { id: "research", name: "Spending on research", code: "GB.XPD.RSDV.GD.ZS", say: v => `${v.toFixed(2)}% of GDP` },
  { id: "articles", name: "Science and technology articles", code: "IP.JRN.ARTC.SC", say: v => Math.round(v).toLocaleString("en") },
];

const ELECTRICITY: (Group & { from: number })[] = [
  { name: "90% or more", from: 90, colour: "s1" },
  { name: "70 to 89%", from: 70, colour: "s2" },
  { name: "40 to 69%", from: 40, colour: "s3" },
  { name: "Under 40%", from: 0, colour: "s6" },
  { name: "No figure", from: -1, colour: "s0" },
];

export type LayerId = "status" | "ailaw" | "law" | "convention" | AgreementId | "internet" | "electricity";

export interface Layer {
  id: LayerId;
  name: string;
  groups: Group[];
  /** The group a country belongs to. */
  of: (country: MapFacts) => string;
  /** Says more than the group name, where there is more to say. */
  tell?: (country: MapFacts) => string;
  note: string;
}

const agreementLayer = (a: Agreement): Layer => ({ id: a.id, name: a.short, groups: [{ name: a.yes, colour: "s1" }, { name: a.no, colour: "s6" }], of: c => (c[a.id] ? a.yes : a.no), note: a.note });

const band = (bands: (Group & { from: number })[], value: number | null) =>
  bands.find(g => (value === null ? -1 : Math.round(value)) >= g.from)?.name ?? "No figure";

// What the map can show.
export const LAYERS: Layer[] = [
  { id: "status", name: "AI policy status", groups: STATUSES, of: c => c.status, note: "" },
  { id: "ailaw", name: "AI bills and laws", groups: Object.values(AI_LAWS), of: c => AI_LAWS[c.ai_stage].name, note: "Bills, drafts and plans for laws about AI, found in public sources by early January 2027. No AI law in force was found. The list may not be complete. Open a country to read more." },
  { id: "law", name: "Data protection law", groups: three(LAWS), of: c => LAWS[c.data_law], note: "Mostly from the list kept by Africa Data Protection, a non-profit, with newer laws and bills added in December 2026." },
  { id: "convention", name: "AU data convention", groups: three(CONVENTION), of: c => CONVENTION[c.malabo], note: "The Malabo Convention on cyber security and personal data. This is the African Union's list of 2 February 2026. Steps taken since then are not shown." },
  ...AGREEMENTS.map(agreementLayer),
  { id: "internet", name: "Internet use", groups: INTERNET, of: c => band(INTERNET, c.internet), tell: c => (c.internet === null ? "No figure" : `${Math.round(c.internet)}% in ${c.internet_year}`), note: "Share of people who use the internet. World Bank, latest year for each country." },
  { id: "electricity", name: "Access to electricity", groups: ELECTRICITY, of: c => band(ELECTRICITY, c.electricity), tell: c => (c.electricity === null ? "No figure" : `${Math.round(c.electricity)}% in ${c.electricity_year}`), note: "Share of people with electricity. World Bank, latest year for each country." },
];

// The headings in the map menu, and the layers under each.
export const LAYER_MENU: [heading: string, layers: LayerId[]][] = [
  ["AI policy", ["status"]],
  ["Laws and agreements", ["ailaw", "law", "convention", ...AGREEMENTS.map(a => a.id)]],
  ["Country figures", ["internet", "electricity"]],
];

// How far a policy goes on a topic. The keys must match "level" in data/topics.json.
export const LEVELS: Record<Level, Meaning & { mark: MarkKind }> = {
  plan: { name: "Sets out action", mark: "full", meaning: "The policy lists a goal, project, rule or specific use on this topic." },
  mention: { name: "Mentions it", mark: "half", meaning: "The policy names the topic, but no step of its own was found." },
  none: { name: "Not found", mark: "empty", meaning: "Nothing was found when reading the document and searching its full text." },
};

// What a public search found for a commitment. The keys must match "result" in data/commitments.json.
export const RESULTS: Record<Result | "unchecked", Meaning & { mark: MarkKind }> = {
  done: { name: "Done", mark: "full", meaning: "A public source shows the result." },
  partly: { name: "Partly done, or in another form", mark: "half", meaning: "A public source shows part of the result, or something close to it." },
  norecord: { name: "No public update found", mark: "empty", meaning: "The target date has passed and nothing public was found. The work may well have been done." },
  unchecked: { name: "Date passed since the last check", mark: "empty", meaning: "The target date passed after this tracker was last updated." },
  notdue: { name: "Still ahead", mark: "later", meaning: "The target date has not come yet." },
};

// The kinds of text that were opened. The keys must match "kind" in data/texts.json.
export const KINDS: Record<TextKind, { read: string; checked: string }> = {
  "Published policy": { read: "Read the policy", checked: "The policy text itself was opened." },
  "Draft": { read: "Read the draft", checked: "The draft text was opened. The final one was not found." },
  "Summary": { read: "Read the summary", checked: "A summary was opened. The full text was not found." },
  "Withdrawn draft": { read: "Read the withdrawn draft", checked: "The withdrawn draft was opened." },
};

// Searches to try inside the documents.
export const EXAMPLES = ["children", "facial recognition", "elections", "Ubuntu", "open source", "drones", "disabilities", "women"];

// Other names people may search for.
export const ALIASES: Record<string, string> = {
  "Cabo Verde": "Cape Verde Cap-Vert",
  "Cameroon": "Cameroun",
  "Central African Republic": "CAR RCA Centrafrique",
  "Chad": "Tchad",
  "Comoros": "Comores",
  "Congo (Democratic Republic)": "DRC DR Congo RDC Kinshasa Zaire",
  "Congo (Republic)": "Congo-Brazzaville Republic of the Congo",
  "Côte d'Ivoire": "Ivory Coast",
  "Egypt": "Égypte",
  "Equatorial Guinea": "Guinea Ecuatorial",
  "Eswatini": "Swaziland",
  "Ethiopia": "Éthiopie",
  "Gambia": "The Gambia",
  "Guinea": "Guinée Conakry",
  "Guinea-Bissau": "Guiné-Bissau",
  "Mauritania": "Mauritanie",
  "Mauritius": "Maurice",
  "Morocco": "Maroc",
  "Mozambique": "Moçambique",
  "Sahrawi Republic": "Western Sahara SADR Sahrawi Arab Democratic Republic",
  "Senegal": "Sénégal",
  "South Africa": "RSA",
  "Tunisia": "Tunisie",
  "São Tomé and Príncipe": "Sao Tome STP",
};

export const STAGES = Object.keys(AI_LAWS) as AiLawStage[];

export const statusRank = (name: StatusName) => STATUSES.findIndex(s => s.name === name);

export const isUnverified = (country: { check_level: CheckLevel }) => Boolean(CHECKS.find(c => c.name === country.check_level)?.unverified);

export const findLayer = (id: string) => LAYERS.find(l => l.id === id);
