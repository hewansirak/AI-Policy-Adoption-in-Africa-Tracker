// Search inside the policy texts. They are large, so they load the first time this view opens.
import { EXAMPLES } from "./config.js";
import { escapeHtml, languageCode, listWords, pageLink, plural, slugify } from "./format.js";
import { parseQuery, prepare, searchTexts } from "./textsearch.js";
import { $, addOptions, countryButton } from "./ui.js";

const FIRST_PAGES = 3, WAIT = 300;

/** Returns "show" for the router, and "open", which starts a search from another part of the page. */
export function setUpSearch(countries, index) {
  const names = index.map(t => t.country).sort((a, b) => a.localeCompare(b, "en"));
  const url = name => countries.find(c => c.country === name).policy_text_url;
  const input = $("text-query"), only = $("text-country"), status = $("text-status"), list = $("text-results");
  let texts, timer, last = "", waiting = false;

  const languages = [...new Set(index.flatMap(t => t.language.split(" and ")))].sort();
  $("search-lead").textContent = `${index.length} documents and ${index.reduce((n, t) => n + t.pages, 0).toLocaleString("en")} pages, in ${listWords(languages)}. A search in one language also finds common words in the others.`;
  addOptions("text-country", names.map(name => ({ value: slugify(name), name })));
  $("examples").innerHTML = EXAMPLES.map(e => `<button class="button">${escapeHtml(e)}</button>`).join("");

  const loadOne = async text => {
    const response = await fetch(`data/text/${text.id}.json`);
    if (!response.ok) throw new Error(`Could not load ${text.id}`);
    return prepare(text, await response.json());
  };
  // After a failure, the next search tries again.
  const load = () => (texts ??= Promise.all(index.map(loadOne)).catch(error => { texts = undefined; throw error; }));

  const page = (text, { page: number, pieces, before, after }) => {
    const words = pieces.map(p => p.text).join("");
    // A Word file has no fixed pages, so its page numbers can differ a little on another computer.
    const label = /\.docx?$/i.test(url(text.country)) ? `About page ${number}` : `Page ${number}`;
    return `<li><a href="${pageLink(url(text.country), number)}">${label}</a><p lang="${languageCode(words, text.language)}" dir="auto">${before ? "… " : ""}${
      pieces.map(p => (p.hit ? `<mark>${escapeHtml(p.text)}</mark>` : escapeHtml(p.text))).join("")}${after ? " …" : ""}</p></li>`;
  };

  const result = text => `
    <li><div>${countryButton(text.country)}<p class="small soft">${plural(text.found.length, "page")}, ${escapeHtml(text.kind.toLowerCase())} in ${escapeHtml(text.language)}</p></div>
    <div><ol>${text.found.slice(0, FIRST_PAGES).map(f => page(text, f)).join("")}</ol>
    ${text.found.length > FIRST_PAGES ? `<button class="button" data-more="${text.id}">Show ${plural(text.found.length - FIRST_PAGES, "more page")}</button>` : ""}</div></li>`;

  async function run() {
    const query = input.value.trim(), key = `${only.value}:${query}`;
    if (key === last) return;
    last = key;
    $("text-also").innerHTML = "";
    if (!query) { status.textContent = ""; list.innerHTML = ""; return; }
    status.textContent = "Searching the documents…";
    let ready;
    try { ready = await load(); } catch (error) {
      last = undefined;
      status.textContent = "The documents could not be loaded. Search again to retry.";
      return console.error(error);
    }
    // Stop here if someone typed something else in the meantime.
    if (key !== last) return;

    const parts = parseQuery(query);
    const chosen = ready.filter(t => !only.value || slugify(t.country) === only.value);
    const found = searchTexts(chosen, parts);
    const pages = found.reduce((n, t) => n + t.found.length, 0);
    const missing = chosen.filter(t => !found.some(f => f.id === t.id)).map(t => t.country).sort((a, b) => a.localeCompare(b, "en"));
    status.textContent = found.length ? `Found on ${plural(pages, "page")} in ${plural(found.length, "document")}.` : "Nothing was found. Try fewer words, or one of the examples.";
    // <bdi> keeps the commas in order when some of the words are in Arabic.
    const also = parts.flatMap(p => p.slice(1)).map(word => `<bdi>${escapeHtml(word)}</bdi>`);
    $("text-also").innerHTML = [
      also.length && `Also searched: ${also.join(", ")}.`,
      found.length && missing.length && `Not found in ${escapeHtml(listWords(missing))}.`,
    ].filter(Boolean).join(" ");
    list.innerHTML = found.map(result).join("");
    list.onclick = event => {
      const button = event.target.closest("[data-more]");
      if (!button) return;
      const text = found.find(t => t.id === button.dataset.more), rest = button.previousElementSibling;
      rest.insertAdjacentHTML("beforeend", text.found.slice(FIRST_PAGES).map(f => page(text, f)).join(""));
      rest.children[FIRST_PAGES].querySelector("a").focus();
      button.remove();
    };
  }

  // The address holds plain letters only, so a search in Arabic or Amharic is not kept in it.
  const address = () => ["search", slugify(input.value)].filter(Boolean).join("-");
  const search = () => {
    clearTimeout(timer);
    run();
    if (location.hash !== `#${address()}`) location.replace(`#${address()}`);
  };
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(search, WAIT); });
  only.addEventListener("input", search);
  $("text-search").addEventListener("submit", event => { event.preventDefault(); search(); });
  $("examples").addEventListener("click", event => {
    if (!event.target.closest("button")) return;
    input.value = event.target.textContent;
    search();
  });

  return {
    show(details) {
      if (details && details !== slugify(input.value)) input.value = details.replaceAll("-", " ");
      load().catch(() => {});
      run();
      if (waiting) input.focus();
      waiting = false;
    },
    open(query, country = "") {
      input.value = query;
      only.value = country;
      // With no words yet, the next thing to do is type them.
      waiting = !query;
      location.hash = address();
    },
  };
}
