// Small helpers with no page access, so they can be tested on their own.
import { STATUSES } from "./config.js";

const MONTHS = "January February March April May June July August September October November December".split(" ");

const stripAccents = text => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Makes text safe to place inside HTML. */
export const escapeHtml = text => String(text ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** "Côte d'Ivoire" becomes "cote-d-ivoire". */
export const slugify = text => stripAccents(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Lower case without accents, for searching. */
export const searchable = text => stripAccents(text).toLowerCase();

/** "2026-04-09" becomes "9 April 2026". Also accepts "2026-04" and "2026". */
export function formatDate(iso) {
  const [year, month, day] = (iso || "").split("-");
  return [day && Number(day), month && MONTHS[month - 1], year].filter(Boolean).join(" ");
}

/** 57532493 becomes "57.5 million", and 134000 becomes "134,000". */
export const formatPeople = number =>
  number < 1e6 ? number.toLocaleString("en") : `${(number / 1e6).toLocaleString("en", { maximumFractionDigits: number < 1e8 ? 1 : 0 })} million`;

/** ["a", "b", "c"] becomes "a, b and c". A comma before the last one keeps names such as "data and privacy" apart. */
export function listWords(words) {
  if (words.length < 2) return words.join("");
  const comma = words.length > 2 && words.some(w => w.includes(" and ")) ? "," : "";
  return `${words.slice(0, -1).join(", ")}${comma} and ${words.at(-1)}`;
}

/** "1 page" or "2 pages". */
export const plural = (number, word) => `${number.toLocaleString("en")} ${word}${number === 1 ? "" : "s"}`;

/** Returns the link if it is https, or an empty string. */
export const safeLink = url => (/^https:\/\//.test(url || "") ? escapeHtml(url) : "");

/** Escapes text and turns any https address in it into a link showing the site name. */
export const linkify = text =>
  escapeHtml(text).replace(/https:\/\/[^\s)]+/g, url => `<a href="${url}">${url.split("/")[2].replace(/^www\./, "")}</a>`);

/** Link to one page of a policy. Browsers open a PDF at that page. */
export function pageLink(url, page) {
  const link = safeLink(url);
  return link && page ? `${link}${/\.pdf$/i.test(url) ? `#page=${Number(page)}` : ""}` : link;
}

/** A topic summary with a link for every page it names, ending with the page it rests on. */
export function topicText({ text, page }, url) {
  const link = (number, label) => `<a href="${pageLink(url, number)}">${label}</a>`;
  const linked = escapeHtml(text).replace(/\b([Pp]ages? )(\d+)(?: and (\d+))?/g, (all, word, first, second) =>
    link(first, word + first) + (second ? ` and ${link(second, second)}` : ""));
  return page ? `${linked} ${link(page, `Page\u00a0${Number(page)}`)}` : linked;
}

/** The language of a passage, for screen readers, fonts and hyphens. */
export function languageCode(text, language) {
  if (/[\u1200-\u137f]/.test(text)) return "am";
  if (/[\u0600-\u06ff]/.test(text)) return "ar";
  return { French: "fr", Portuguese: "pt" }[language] || "en";
}

export const statusRank = name => STATUSES.findIndex(s => s.name === name);

export function toCsv(rows) {
  if (!rows.length) return "";
  const columns = [...new Set(rows.flatMap(Object.keys))];
  const cell = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [columns.join(","), ...rows.map(row => columns.map(c => cell(row[c])).join(","))].join("\n");
}

export const citation = (country, siteUrl) =>
  `"${country.country}." African AI policy tracker. Status: ${country.status}. Last checked ${formatDate(country.last_checked)}. ${siteUrl}#${slugify(country.country)}`;
