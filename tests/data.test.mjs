// Tests for the data, the calculations and the tools. They need no browser.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import test from "node:test";
import { citation, escapeHtml, formatDate, formatPeople, linkify, listWords, pageLink, safeLink, slugify, toCsv, topicText } from "../js/format.js";
import { withAiLaws } from "../js/ailaws.js";
import { dueBy, lastDay, resultOf, today } from "../js/dates.js";
import { filterCountries, inGroup, layersFor, matchingTopics } from "../js/filter.js";
import { comingUp, findings, publishedByYear } from "../js/findings.js";
import { parseAddress, splitSlugs } from "../js/router.js";
import { fold, parseQuery, prepare, searchTexts } from "../js/textsearch.js";
import { findProblems, readData, toCheckAgain } from "../tools/check-data.mjs";
import { checkLink, collectLinks, compare, toMarkdown } from "../tools/check-links.mjs";

const data = readData();
const countries = withAiLaws(data.countries.map(c => ({ ...c, ...data.context.find(x => x.country === c.country) })), data["ai-laws"]);
const texts = data.texts.map(t => prepare(t, t.content));
const everything = { query: "", group: "", region: "", year: "", sort: "progress", disagree: false };
const find = change => filterCountries(countries, { ...everything, ...change }, data.topics).map(c => c.country);
const search = query => searchTexts(texts, parseQuery(query));

test("the published data has no problems", () => assert.deepEqual(findProblems(data), []));

test("bad records are caught", () => {
  const broken = structuredClone(data);
  const kenya = list => list.find(x => x.country === "Kenya");
  broken.countries[0].source_url = "";
  broken.countries[1].last_checked = "2026-13-40";
  broken.countries[2].status = "Maybe";
  kenya(broken.countries).policy_text_url = "";
  broken.changes[0].source_url = "javascript:alert(1)";
  kenya(broken.context).internet = 350;
  broken.topics.policies.Ghana.entries.skills.quote = ["Words that are not in the policy"];
  broken.commitments[0].due = "2099";
  broken.commitments[1].id = broken.commitments[0].id;
  broken["ai-laws"][0].sources = [];
  broken["ai-laws"][1].stage = "none";
  const problems = findProblems(broken).join("\n");
  for (const text of [
    "no https source link", "no last-checked date", 'unknown status "Maybe"', "Kenya: published, but no link", "a recent change needs", "Kenya: no internet use",
    "is not on page", "does not fit its due date", "an id appears twice", "needs a source with a title and link", 'unknown stage "none"',
  ]) assert.match(problems, new RegExp(text));
});

test("each country gets its own AI bills and laws, furthest first", () => {
  const law = (country, stage) => ({ country, stage });
  const [a, b] = withAiLaws([{ country: "A" }, { country: "B" }], [law("A", "planned"), law("A", "law"), law("A", "bill")]);
  assert.deepEqual(a.ai_laws.map(l => l.stage), ["law", "bill", "planned"]);
  assert.equal(a.ai_stage, "law");
  assert.deepEqual([b.ai_laws, b.ai_stage], [[], "none"]);
  // Without the file, the site must not say that nothing was found.
  assert.equal(withAiLaws([{ country: "A" }], null)[0].ai_stage, undefined);
  assert.deepEqual(layersFor([{ country: "A" }]).map(l => l.id), ["status"]);
  assert.ok(find({ query: "Artificial Intelligence Bill, 2026" }).includes("Kenya"));
});

test("search ignores accents and knows other names", () => {
  assert.deepEqual(find({ query: "cote d'iv" }), ["Côte d'Ivoire"]);
  assert.equal(find({ query: "Ivory Coast" })[0], "Côte d'Ivoire");
  assert.equal(find({ query: "Swaziland" })[0], "Eswatini");
  assert.equal(find({ query: "niger" })[0], "Nigeria");
  assert.ok(find({ query: "STRATÉGIE" }).includes("Benin"));
  assert.deepEqual(find({ query: "zzzz" }), []);
});

test("filters work alone and together", () => {
  assert.equal(find({}).length, 55);
  assert.equal(find({ group: "status:Published" }).length, countries.filter(c => c.status === "Published").length);
  assert.equal(find({ group: "law:Law adopted" }).length, countries.filter(c => c.data_law === "law").length);
  assert.ok(find({ group: "status:Published", region: "East" }).includes("Kenya"));
  assert.equal(find({ sort: "name" })[0], "Algeria");
  assert.equal(find({ sort: "people" })[0], "Nigeria");
  assert.ok(find({ disagree: true }).length > 0);
  assert.ok(inGroup({ internet: 79.6 }, "internet:80% or more"));
});

test("search reaches topic summaries", () => {
  const topics = { topics: [{ id: "health", name: "Health" }], policies: { Kenya: { entries: { health: { level: "plan", text: "Trains nurses", page: 3 } } } } };
  assert.deepEqual(filterCountries(countries, { ...everything, query: "nurses" }, topics).map(c => c.country), ["Kenya"]);
  assert.equal(matchingTopics({ country: "Kenya" }, "nurses", topics)[0].name, "Health");
});

test("an address names a view, its details or a country", () => {
  const slugs = ["guinea", "guinea-bissau", "kenya", "cote-d-ivoire"];
  assert.deepEqual(parseAddress("#kenya", slugs), { country: "kenya" });
  assert.deepEqual(parseAddress("#topics-health", slugs), { view: "topics", details: "health" });
  assert.deepEqual(parseAddress("#compare", slugs), { view: "compare", details: "" });
  for (const unknown of ["", "#", "#nothing", "#topicsx"]) assert.equal(parseAddress(unknown, slugs).view, "overview");
  assert.deepEqual(splitSlugs("guinea-bissau-cote-d-ivoire-guinea", slugs), ["guinea-bissau", "cote-d-ivoire", "guinea"]);
  assert.deepEqual(splitSlugs("atlantis", slugs), []);
});

test("due dates cover the whole year or month", () => {
  assert.equal(lastDay("2027"), "2027-12-31");
  assert.equal(lastDay("2028-02"), "2028-02-29");
  assert.equal(lastDay("2027-04-24"), "2027-04-24");
  assert.equal(dueBy("2027"), "by the end of 2027");
  assert.equal(today(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
  const c = { result: "notdue", due: "2026-12" };
  assert.equal(resultOf(c, "2026-12-31"), "notdue");
  assert.equal(resultOf(c, "2027-01-01"), "unchecked");
  assert.equal(resultOf({ ...c, result: "done" }, "2027-01-01"), "done");
  assert.ok(toCheckAgain(data, "2036-01-01").length > toCheckAgain(data, "2027-01-01").length);
});

test("the agreements and figures match what was collected", () => {
  const signed = id => countries.filter(c => c[id]).length;
  assert.deepEqual(["kigali", "delhi", "waico"].map(signed), [49, 12, 14]);
  const sahrawi = countries.find(c => c.country === "Sahrawi Republic");
  assert.deepEqual([sahrawi.population, sahrawi.electricity, sahrawi.kigali], [null, null, false]);
  assert.ok(countries.every(c => c.country === "Sahrawi Republic" || c.electricity > 0));
});

test("the key findings add up", () => {
  const published = countries.filter(c => c.status === "Published");
  const [reach, topic, commitments, laws] = findings({ ...data, countries }, "2026-12-24");
  const share = published.reduce((n, c) => n + c.population, 0) / countries.reduce((n, c) => n + c.population, 0);
  assert.match(reach.title, new RegExp(`^${Math.round(share * 100)}% of Africans`));
  assert.equal(reach.marks.length, 55);
  assert.equal(topic.marks.length, Object.keys(data.topics.policies).length);
  assert.equal(commitments.marks.length, data.commitments.length);
  assert.match(commitments.title, /^2030 is the year to watch/);
  assert.equal(laws.marks.filter(m => m === "full").length, countries.filter(c => c.data_law === "law").length);
  assert.equal(publishedByYear(countries).flatMap(([, list]) => list).length, published.length);
  assert.ok(comingUp(data.commitments, "2026-12-24").every(c => lastDay(c.due) >= "2026-12-24"));
});

test("the document search works across languages", () => {
  for (const t of texts) assert.ok(t.pages.every((page, i) => page.length === t.folded[i].length), t.country);
  const women = search("women").map(t => t.country);
  for (const name of ["Ghana", "Senegal", "Mozambique", "Ethiopia"]) assert.ok(women.includes(name), name);
  for (const same of ["femmes", "mulheres", "المرأة", "ሴቶች"]) assert.deepEqual(search(same).map(t => t.country).sort(), [...women].sort(), same);
  assert.equal(fold("Ḥélène Ûñ ኀይል أحمد"), "helene un ሀይል احمد");
});

test("the document search finds words, phrases and endings", () => {
  const [text] = [prepare({ country: "Test" }, ["Contents … 1 … 2 … 3 … 4 … 5 … 6 drones", "The AI Act and the act of using drones.", "An actor and a drone. AI."])];
  const pages = query => (searchTexts([text], parseQuery(query))[0]?.found || []).map(f => f.page);
  assert.deepEqual(pages("drone"), [2, 3, 1], "contents pages go last");
  assert.deepEqual(pages("AI act"), [2], "short words match in full");
  assert.deepEqual(pages('"act of using"'), [2]);
  assert.deepEqual(pages('"using act"'), []);
  assert.deepEqual(pages("(.*"), []);
  const { pieces } = searchTexts([text], parseQuery("drones"))[0].found.find(f => f.page === 2);
  assert.deepEqual(pieces.filter(p => p.hit).map(p => p.text), ["drones"]);
  assert.equal(pieces.map(p => p.text).join(""), "The AI Act and the act of using drones.");
});

test("text and links are made safe", () => {
  assert.equal(escapeHtml(`<b a="1">'&`), "&#60;b a=&#34;1&#34;&#62;&#39;&#38;");
  assert.equal(safeLink("javascript:alert(1)"), "");
  assert.equal(linkify("See https://www.unesco.org/a<b"), `See <a href="https://www.unesco.org/a&#60;b">unesco.org</a>`);
  assert.equal(pageLink("https://a.org/x.pdf", 7), "https://a.org/x.pdf#page=7");
  assert.equal(pageLink("https://a.org/x/", 7), "https://a.org/x/");
  const to = (n, label) => `<a href="https://a.org/x.pdf#page=${n}">${label}</a>`;
  assert.equal(topicText({ text: "A <fund>. Pages 5 and 6 add tax breaks.", page: 4 }, "https://a.org/x.pdf"),
    `A &#60;fund&#62;. ${to(5, "Pages 5")} and ${to(6, "6")} add tax breaks. ${to(4, "Page\u00a04")}`);
});

test("dates, numbers, lists, citations and CSV read well", () => {
  assert.equal(formatDate("2026-04-09"), "9 April 2026");
  assert.equal(formatDate("2026-04"), "April 2026");
  assert.equal(formatDate(""), "");
  assert.equal(formatPeople(57532493), "57.5 million");
  assert.equal(formatPeople(132779), "132,779");
  assert.equal(listWords(["a", "b", "c"]), "a, b and c");
  assert.equal(listWords(["data and privacy", "law", "jobs"]), "data and privacy, law, and jobs");
  assert.equal(slugify("São Tomé and Príncipe"), "sao-tome-and-principe");
  assert.equal(new Set(countries.map(c => slugify(c.country))).size, 55);
  assert.equal(citation({ country: "Kenya", status: "Published", last_checked: "2026-12-23" }, "https://a.org/"), `"Kenya." African AI policy tracker. Status: Published. Last checked 23 December 2026. https://a.org/#kenya`);
  assert.equal(toCsv([{ a: 'say "hi"', b: "x,y" }]), 'a,b\n"say ""hi""","x,y"');
});

test("older browsers get the same light colours", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const first = css.slice(0, css.indexOf("@supports"));
  const pairs = [...css.matchAll(/(--[\w-]+): light-dark\((#\w+),/g)];
  assert.ok(pairs.length > 10);
  for (const [, name, light] of pairs) assert.ok(first.includes(`${name}: ${light};`), name);
});

test("the link checker covers every kind of link", () => {
  const links = collectLinks(data);
  assert.equal([...links.values()].filter(l => l.policy).length, data.countries.filter(c => c.policy_text_url).length);
  for (const url of [data.changes[0].source_url, data.context[0].data_law_url, data.commitments.find(c => c.evidence?.length).evidence[0].url, data["ai-laws"][0].sources[0].url]) assert.ok(links.has(url), url);
});

test("the link checker tells broken, changed and unclear apart", async () => {
  const server = http.createServer((request, response) => {
    const status = { "/gone": 404, "/refused": 403 }[request.url] || 200;
    response.writeHead(status, { "content-type": request.url === "/page" ? "text/html" : "application/pdf" }).end("hello");
  });
  await new Promise(resolve => server.listen(0, resolve));
  const { port } = server.address();
  const at = path => `http://localhost:${port}${path}`;
  const urls = ["/gone", "/refused", "/policy", "/page"].map(at);
  const results = Object.fromEntries(await Promise.all(urls.map(async url => [url, await checkLink(url)])));
  server.close();
  assert.deepEqual(urls.map(u => results[u].state), ["broken", "unclear", "ok", "ok"]);
  assert.equal(results[at("/page")].fingerprint, undefined);
  const links = new Map(urls.map(url => [url, { country: "Test", policy: true }]));
  const report = compare(links, results, { [at("/policy")]: { fingerprint: "old" } });
  assert.deepEqual([report.broken.length, report.unclear.length, report.changed.length], [1, 1, 1]);
  assert.match(toMarkdown(report), /Broken links/);
  assert.match(toMarkdown({ ...report, due: ["Kenya: a task (2027)"] }), /now due[^]*- Kenya: a task/);
  assert.match(toMarkdown({ broken: [], changed: [], unclear: [] }), /All links work/);
});
