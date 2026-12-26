// Small helpers for text, dates, numbers and links.
import type { Country, CountryRecord } from "./types.js";

const MONTHS = "January February March April May June July August September October November December".split(" ");

const stripAccents = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** "Côte d'Ivoire" becomes "cote-d-ivoire". */
export const slugify = (text: string) => stripAccents(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Lower case without accents, for searching. */
export const searchable = (text: string) => stripAccents(text).toLowerCase();

/** "2026-04-09" becomes "9 April 2026". Also accepts "2026-04" and "2026". */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return [day && Number(day), month && MONTHS[Number(month) - 1], year].filter(Boolean).join(" ");
}

/** 57532493 becomes "57.5 million", and 134000 becomes "134,000". */
export const formatPeople = (number: number) =>
  number < 1e6 ? number.toLocaleString("en") : `${(number / 1e6).toLocaleString("en", { maximumFractionDigits: number < 1e8 ? 1 : 0 })} million`;

/** ["a", "b", "c"] becomes "a, b and c". A comma before the last one keeps names such as "data and privacy" apart. */
export function listWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  const comma = words.length > 2 && words.some(w => w.includes(" and ")) ? "," : "";
  return `${words.slice(0, -1).join(", ")}${comma} and ${words.at(-1)}`;
}

/** "1 page" or "2 pages". */
export const plural = (number: number, word: string) => `${number.toLocaleString("en")} ${word}${number === 1 ? "" : "s"}`;

export const byName = (a: { country: string }, b: { country: string }) => a.country.localeCompare(b.country, "en");

/** The title and its years. The invisible marks around the dash keep "2025–2030" on one line. */
export const documentTitle = (c: Pick<CountryRecord, "title" | "years">) => c.title + (c.years ? `, ${c.years.replace("-", "\u2060–\u2060")}` : "");

/** Link to one page of a policy. Browsers open a PDF at that page. */
export const pageLink = (url: string, page?: number) => (url && page && /\.pdf$/i.test(url) ? `${url}#page=${page}` : url);

export interface TextPart {
  text: string;
  href?: string;
}

/** Splits text into plain parts and links. A link shows the name of its site. */
export function linkParts(text: string): TextPart[] {
  return text.split(/(https:\/\/[^\s)]+)/).filter(Boolean).map(part =>
    part.startsWith("https://") ? { text: new URL(part).hostname.replace(/^www\./, ""), href: part } : { text: part });
}

/** Splits a topic summary into parts, with a link for every page it names. */
export function pageParts(text: string, url: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const match of text.matchAll(/\b([Pp]ages? )(\d+)(?: and (\d+))?/g)) {
    const [all, word = "", first = "", second] = match;
    parts.push({ text: text.slice(at, match.index) }, { text: word + first, href: pageLink(url, Number(first)) });
    if (second) parts.push({ text: " and " }, { text: second, href: pageLink(url, Number(second)) });
    at = match.index + all.length;
  }
  parts.push({ text: text.slice(at) });
  return parts.filter(p => p.text);
}

/** The language of a passage, for screen readers, fonts and hyphens. */
export function languageCode(text: string, language = ""): "am" | "ar" | "fr" | "pt" | "en" {
  if (/[\u1200-\u137f]/.test(text)) return "am";
  if (/[\u0600-\u06ff]/.test(text)) return "ar";
  if (language === "French") return "fr";
  return language === "Portuguese" ? "pt" : "en";
}

export type CsvRow = Record<string, string | number | boolean | null | undefined>;

export function toCsv(rows: CsvRow[]): string {
  if (!rows.length) return "";
  const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
  const cell = (value: CsvRow[string]) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [columns.join(","), ...rows.map(row => columns.map(c => cell(row[c])).join(","))].join("\n");
}

export const citation = (country: Pick<Country, "country" | "status" | "last_checked" | "slug">, siteUrl: string) =>
  `"${country.country}." African AI policy tracker. Status: ${country.status}. Last checked ${formatDate(country.last_checked)}. ${siteUrl}/countries/${country.slug}`;
