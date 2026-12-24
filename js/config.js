// Settings, and the words the site uses for every label.

// Citations use the address the site is opened from. The preview on claude.ai has a fixed one.
const here = globalThis.location;
export const SITE_URL = here?.protocol.startsWith("http") && !here.hostname.includes("claude")
  ? here.origin + here.pathname
  : "https://claude.ai/artifact/DHqVx3Mv9rvPSDsymZHsfQ";

// Where people report mistakes, such as a GitHub issues page.
// While this is empty, the site shows no "Suggest a correction" link.
export const CORRECTIONS_URL = "";

// Statuses in order of progress. The names must match "status" in data/countries.json.
export const STATUSES = [
  { name: "Published", colour: "--s1", meaning: "The final text is online, and the government approved, launched or posted it." },
  { name: "Launched, final text not found yet", colour: "--s2", meaning: "The government presented or launched it, but the full final text was not found." },
  { name: "Awaiting final approval", colour: "--s3", meaning: "Validated or complete, but the last approval step was not found." },
  { name: "Draft or in development", colour: "--s4", meaning: "Being written, consulted on or planned." },
  { name: "Withdrawn", colour: "--s5", meaning: "Formally pulled back." },
  { name: "None found", colour: "--s6", meaning: "No national AI strategy or policy was found." },
];

// How a country was checked, strongest first. The names must match "check_level".
export const CHECKS = [
  { name: "Policy text opened", meaning: "The policy itself was opened, or the draft or summary that is online." },
  { name: "Government page opened", meaning: "A government page was opened, but not a policy text." },
  { name: "News, UN or OECD page opened", meaning: "The status rests on a news, UN or OECD page." },
  { name: "Other tracker only", meaning: "The status rests on another tracker.", unverified: true },
];

// Data protection laws. The keys must match "data_law" in data/context.json.
export const LAWS = { law: "Law adopted", bill: "Bill or draft", none: "None found" };

// The African Union's data protection convention. The keys must match "malabo" in data/context.json.
export const CONVENTION = { ratified: "Ratified", signed: "Signed, not ratified", none: "Not signed" };

const INTERNET = [
  { name: "80% or more", from: 80, colour: "--s1" },
  { name: "60 to 79%", from: 60, colour: "--s2" },
  { name: "40 to 59%", from: 40, colour: "--s3" },
  { name: "20 to 39%", from: 20, colour: "--s4" },
  { name: "Under 20%", from: 0, colour: "--s6" },
  { name: "No figure", from: -1, colour: "--s5" },
];

const three = names => Object.values(names).map((name, i) => ({ name, colour: ["--s1", "--s3", "--s6"][i] }));

// What the map can show. "of" gives the group a country belongs to, and "tell" says more than the group name.
export const LAYERS = [
  { id: "status", name: "AI policy status", groups: STATUSES, of: c => c.status, note: "" },
  { id: "law", name: "Data protection law", groups: three(LAWS), of: c => LAWS[c.data_law], note: "Mostly from the list kept by Africa Data Protection, a non-profit, with newer laws and bills added in December 2026." },
  { id: "internet", name: "Internet use", groups: INTERNET, of: c => INTERNET.find(g => (c.internet === null ? -1 : Math.round(c.internet)) >= g.from)?.name, tell: c => (c.internet === null ? "No figure" : `${Math.round(c.internet)}% in ${c.internet_year}`), note: "Share of people who use the internet. World Bank, latest year for each country." },
  { id: "convention", name: "AU data convention", groups: three(CONVENTION), of: c => CONVENTION[c.malabo], note: "The Malabo Convention on cyber security and personal data. African Union list of 8 July 2024." },
];

// How far a policy goes on a topic. The keys must match "level" in data/topics.json.
export const LEVELS = {
  plan: { name: "Sets out action", mark: "full", meaning: "The policy lists a goal, project, rule or specific use on this topic." },
  mention: { name: "Mentions it", mark: "half", meaning: "The policy names the topic, but no step of its own was found." },
  none: { name: "Not found", mark: "empty", meaning: "Nothing was found when reading the document and searching its full text." },
};

// What a public search found for a commitment. The keys must match "result" in data/commitments.json.
export const RESULTS = {
  done: { name: "Done", mark: "full", meaning: "A public source shows the result." },
  partly: { name: "Partly done, or in another form", mark: "half", meaning: "A public source shows part of the result, or something close to it." },
  norecord: { name: "No public update found", mark: "empty", meaning: "The target date has passed and nothing public was found. The work may well have been done." },
  unchecked: { name: "Date passed since the last check", mark: "empty", meaning: "The target date passed after this tracker was last updated." },
  notdue: { name: "Still ahead", mark: "later", meaning: "The target date has not come yet." },
};

// The kinds of text that were opened. The keys must match "kind" in data/texts.json.
export const KINDS = {
  "Published policy": { read: "Read the policy", checked: "The policy text itself was opened." },
  "Draft": { read: "Read the draft", checked: "The draft text was opened. The final one was not found." },
  "Summary": { read: "Read the summary", checked: "A summary was opened. The full text was not found." },
  "Withdrawn draft": { read: "Read the withdrawn draft", checked: "The withdrawn draft was opened." },
};

// Searches to try inside the documents.
export const EXAMPLES = ["children", "facial recognition", "elections", "Ubuntu", "open source", "drones", "disabilities", "women"];

// Other names people may search for.
export const ALIASES = {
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
