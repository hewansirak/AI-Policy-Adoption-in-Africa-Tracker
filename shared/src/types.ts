// The shape of every record in data/. Dates are "2026", "2026-04" or "2026-04-09".

export type StatusName =
  | "Published"
  | "Launched, final text not found yet"
  | "Awaiting final approval"
  | "Draft or in development"
  | "Withdrawn"
  | "None found";

export type CheckLevel = "Policy text opened" | "Government page opened" | "News, UN or OECD page opened" | "Other tracker only";

/** data/countries.json */
export interface CountryRecord {
  country: string;
  subregion: string;
  status: StatusName;
  title: string;
  years: string;
  key_date: string;
  event: string;
  policy_text_url: string;
  source_url: string;
  check_level: CheckLevel;
  trackers_disagree: "Yes" | "No" | "";
  notes: string;
  last_checked: string;
  second_check: string;
}

export type DataLaw = "law" | "bill" | "none";
export type Convention = "ratified" | "signed" | "none";
export type FigureId = "electricity" | "mobile" | "broadband" | "literacy" | "tertiary" | "research" | "articles";
export type AgreementId = "kigali" | "delhi" | "waico";

type Figures = Record<FigureId, number | null> & Record<`${FigureId}_year`, number | null>;

/** data/context.json. A figure is null where the World Bank publishes none. */
export interface Context extends Figures, Record<AgreementId, boolean> {
  country: string;
  population: number | null;
  population_year: number | null;
  internet: number | null;
  internet_year: number | null;
  data_law: DataLaw;
  data_law_name: string;
  data_law_authority: string;
  data_law_url: string;
  malabo: Convention;
  malabo_date: string;
}

export interface Source {
  title: string;
  url: string;
}

export type AiLawStage = "law" | "bill" | "planned" | "none";

/** data/ai-laws.json */
export interface AiLaw {
  country: string;
  stage: Exclude<AiLawStage, "none">;
  name: string;
  date: string;
  text: string;
  sources: Source[];
  last_checked: string;
}

export type TextKind = "Published policy" | "Draft" | "Summary" | "Withdrawn draft";

/** data/texts.json. The pages themselves are in data/text/<id>.json. */
export interface PolicyText {
  id: string;
  country: string;
  language: string;
  kind: TextKind;
  pages: number;
  words: number;
  sha256: string;
}

export type Level = "plan" | "mention" | "none";

export interface TopicEntry {
  level: Level;
  text?: string;
  page?: number;
  /** The policy's own words, in one or more parts. */
  quote?: string[];
  /** Something from the news that the document does not say. */
  reported?: { text: string; url: string };
}

export interface Topic {
  id: string;
  name: string;
  question: string;
}

export interface TopicPolicy {
  read_on: string;
  note?: string;
  entries: Record<string, TopicEntry>;
}

/** data/topics.json */
export interface Topics {
  topics: Topic[];
  policies: Record<string, TopicPolicy>;
}

export type Result = "done" | "partly" | "norecord" | "notdue";

/** data/commitments.json */
export interface Commitment {
  id: string;
  country: string;
  topic: string;
  commitment: string;
  due: string;
  due_text: string;
  page: number;
  quote: string[];
  result: Result;
  found?: string;
  evidence?: Source[];
  last_checked: string;
}

/** data/changes.json */
export interface Change {
  date: string;
  country: string;
  text: string;
  source_url: string;
}

/** data/shapes.json. Small islands are dots, because their shapes would be too small to see. */
export type Shape = { name: string; label?: string; lx?: number; ly?: number } & ({ d: string; dot?: undefined } | { dot: 1; x: number; y: number; d?: undefined });

/** Everything about one country, joined from the files above. */
export interface Country extends CountryRecord, Omit<Context, "country"> {
  slug: string;
  ai_laws: AiLaw[];
  ai_stage: AiLawStage;
  text?: PolicyText;
}

/** The facts that the map's layers are made from. */
export type MapFacts = Pick<Country, "country" | "slug" | "status" | "ai_stage" | "data_law" | "malabo" | "internet" | "internet_year" | "electricity" | "electricity_year" | AgreementId>;
