// Finds words in the policy texts. No page access, so it can be tested on its own.
import { SAME_MEANING } from "./words.js";

const LETTER = "[\\p{L}\\p{N}]", REST = "[\\p{L}\\p{M}\\p{N}]*";
const SNIPPET = 230;

// Amharic letters that sound the same, as [first letter, first letter to use instead]. Each row has eight letters.
const AMHARIC = [[0x1210, 0x1200], [0x1280, 0x1200], [0x1220, 0x1230], [0x12d0, 0x12a0], [0x1340, 0x1338]];
const ONE_FOR_ONE = { "ى": "ي", "ة": "ه", "’": "'", "‘": "'", "“": '"', "”": '"', "«": '"', "»": '"', "–": "-", "\u2011": "-" };
const known = new Map();

function foldLetter(letter) {
  if (!known.has(letter)) {
    const code = letter.charCodeAt(0);
    const row = AMHARIC.find(([from]) => code >= from && code < from + 8);
    known.set(letter, ONE_FOR_ONE[letter] ?? (row ? String.fromCharCode(code - row[0] + row[1]) : letter.normalize("NFD")[0]));
  }
  return known.get(letter);
}

/** Lower case without accents. Every letter becomes exactly one letter, so places in the text stay the same. */
export const fold = text => text.replace(/[^\0-\x7f]/g, foldLetter).toLowerCase();

const escapePattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A word or phrase as part of a pattern for folded text. */
function wordSource(term) {
  const body = escapePattern(fold(term)).replace(/[ -]+/g, "[ -]?").replace(/'/g, "'?");
  // Arabic and Amharic join words such as "the", "and" and "of" to the front of the next word.
  const joined = /[\u0600-\u06ff]/.test(term) ? "(?:[وفبكل]?ال|لل|[وفبكل])?" : /[\u1200-\u137f]/.test(term) ? "[የበለከ]?" : "";
  return joined + body;
}

/** The matches that begin where a word begins. Older Safari cannot look behind a match, so the pattern does not check this itself. */
function* wordMatches(text, pattern) {
  for (const match of text.matchAll(pattern)) {
    if (!/[\p{L}\p{N}]/u.test(text.charAt(match.index - 1))) yield match;
  }
}

/** Finds a word with any ending. Short words must match in full, or with an "s". */
const anyEnding = term => wordSource(term) + (term.length < 4 ? `s?(?!${LETTER})` : REST);

/**
 * Splits a search into parts that must all be on the same page.
 * Each part lists the words that count as a match: the word itself, and the same word in other languages.
 */
export function parseQuery(query) {
  const parts = [];
  let rest = fold(query).replace(/"([^"]+)"/g, (all, phrase) => {
    if (phrase.trim()) parts.push([phrase.trim()]);
    return " ";
  });
  for (const group of SAME_MEANING) {
    const inQuery = word => wordMatches(rest, new RegExp(`${wordSource(word)}\\p{L}{0,3}(?!${LETTER})`, "gu")).next().value;
    const found = group.find(inQuery);
    if (!found) continue;
    const match = inQuery(found);
    rest = `${rest.slice(0, match.index)} ${rest.slice(match.index + match[0].length)}`;
    parts.push([found, ...group.filter(word => word !== found)]);
  }
  for (const [word] of rest.matchAll(/[\p{L}\p{M}\p{N}]+(?:[-'][\p{L}\p{M}\p{N}]+)*/gu)) parts.push([word]);
  return parts;
}

/** Cuts the piece of a page where most parts of the search sit together. Returns [{ text, hit }]. */
function snippet(page, folded, patterns) {
  const hits = patterns.flatMap((p, part) => [...wordMatches(folded, p)].map(m => ({ part, start: m.index, end: m.index + m[0].length })));
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  let best = { parts: 0 };
  for (const first of hits) {
    const near = hits.filter(h => h.start >= first.start && h.end <= first.start + SNIPPET - 60);
    const parts = new Set(near.map(h => h.part)).size;
    if (parts > best.parts) best = { parts, near };
  }
  if (!best.near?.length) best.near = hits.slice(0, 1);

  // Starts and ends at a space, so no word is cut in half.
  const nextSpace = at => { while (at > 0 && at < page.length && !/\s/.test(page[at])) at++; return Math.min(Math.max(at, 0), page.length); };
  const from = nextSpace(best.near[0].start - 60), to = nextSpace(Math.max(from + SNIPPET, best.near.at(-1).end));
  const pieces = [];
  let at = from;
  for (const { start, end } of hits.filter(h => h.start >= from && h.end <= to)) {
    if (start < at) continue;
    pieces.push({ text: page.slice(at, start), hit: false }, { text: page.slice(start, end), hit: true });
    at = end;
  }
  pieces.push({ text: page.slice(at, to), hit: false });
  return { pieces: pieces.filter(p => p.text), parts: best.parts, before: from > 0, after: to < page.length };
}

/** Prepares a policy for searching. "pages" is a list of page texts. */
export const prepare = (text, pages) => ({ ...text, pages, folded: pages.map(fold) });

/** Finds the pages of each policy that have every part of the search, best pages first. */
export function searchTexts(texts, parts) {
  if (!parts.length) return [];
  const sources = parts.map(words => `(?:${words.map(anyEnding).join("|")})`);
  const needed = sources.map(source => new RegExp(source, "gu"));
  const onPage = page => needed.every(p => !wordMatches(page, p).next().done);
  // Pages where the words stand side by side, as typed, count for more.
  const patterns = parts.length > 1 ? [...needed, new RegExp(sources.join("[ -]"), "gu")] : needed;
  return texts.map(text => {
    const found = text.folded.flatMap((page, i) => {
      if (!onPage(page)) return [];
      // A page full of dots is a table of contents, so it goes last.
      const contents = (page.match(/…/g) || []).length > 5;
      return [{ page: i + 1, contents, ...snippet(text.pages[i], page, patterns) }];
    });
    found.sort((a, b) => a.contents - b.contents || b.parts - a.parts || a.page - b.page);
    return { ...text, found };
  }).filter(t => t.found.length).sort((a, b) => b.found.length - a.found.length || a.country.localeCompare(b.country, "en"));
}
