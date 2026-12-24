// Pieces of HTML used in more than one part of the page.
import { CHECKS, STATUSES } from "./config.js";
import { escapeHtml, languageCode, safeLink, slugify, statusRank, topicText } from "./format.js";

export const $ = id => document.getElementById(id);

export const swatch = colour => `<span class="swatch" style="background:var(${colour})"></span>`;

export const statusChip = status => `<span class="chip">${swatch(STATUSES[statusRank(status)].colour)}<span>${escapeHtml(status)}</span></span>`;

export const countryButton = name => `<button class="link" data-country="${slugify(name)}">${escapeHtml(name)}</button>`;

export const isUnverified = country => Boolean(CHECKS.find(c => c.name === country.check_level)?.unverified);

/** The title and its years. The invisible marks around the dash keep "2025–2030" on one line. */
export const documentTitle = c => escapeHtml(c.title) + (c.years ? `, ${escapeHtml(c.years).replace("-", "\u2060–\u2060")}` : "");

/** A small square: "full", "half" or "empty". "later" is a dot, for things that are still ahead. */
export const mark = (kind, title = "") => `<i class="mark ${kind}"${title ? ` title="${escapeHtml(title)}"` : ""}></i>`;

/** The policy's own words, shown when asked for. A quote made of several parts has "…" between them. */
export function originalWords(quote, language) {
  if (!quote?.length) return "";
  const words = quote.join(" … ");
  return `<details class="words"><summary>Show the original words</summary><blockquote lang="${languageCode(words, language)}" dir="auto">${escapeHtml(words)}</blockquote></details>`;
}

/** What a policy says on a topic: the summary, its page link, and the policy's own words. */
export function topicEntry(entry, country) {
  const { reported } = entry;
  const outside = reported ? ` ${escapeHtml(reported.text)} <a href="${safeLink(reported.url)}">News source</a>` : "";
  return `<p>${topicText(entry, country.policy_text_url)}${outside}</p>${originalWords(entry.quote, country.text?.language)}`;
}

/** Fills a menu with options. A string is both the label and the value. */
export const addOptions = (id, options) =>
  $(id).insertAdjacentHTML("beforeend", options.map(o => `<option value="${escapeHtml(o.value ?? o)}">${escapeHtml(o.name ?? o)}</option>`).join(""));

/** Shows a short message on a button, then puts its label back. */
export function flash(button, message) {
  button.dataset.label ??= button.textContent;
  button.textContent = message;
  clearTimeout(button.timer);
  button.timer = setTimeout(() => (button.textContent = button.dataset.label), 2500);
}

export function copy(button, text, message) {
  navigator.clipboard.writeText(text).then(() => flash(button, message), () => flash(button, "Copying was blocked"));
}
