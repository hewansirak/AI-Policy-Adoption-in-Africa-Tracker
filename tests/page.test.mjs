// Opens the real page in Chrome and uses it the way a visitor would.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { slugify } from "../js/format.js";
import { VIEWS } from "../js/router.js";
import { readData } from "../tools/check-data.mjs";
import { serve } from "../tools/serve.mjs";

const { countries, context, changes, topics, commitments, texts, "ai-laws": aiLaws } = readData();
const published = countries.filter(c => c.status === "Published");
const policies = Object.keys(topics.policies);
let server, browser, page, url;
const errors = [];

const count = () => page.textContent("#count");
const openPanel = name => page.waitForFunction(n => document.querySelector("#country[open] h2")?.textContent === n, name);
const go = async (address, name = address.split("-")[0]) => {
  await page.evaluate(hash => (location.hash = hash), address);
  await page.waitForFunction(v => document.querySelector("[data-view]:not([hidden])").dataset.view === v, name);
};
const openPage = async options => {
  const opened = await browser.newPage(options);
  // The font is decoration, so the tests do not wait for it.
  await opened.route(/fonts\.googleapis/, route => route.abort());
  opened.on("pageerror", error => errors.push(error.message));
  return opened;
};

before(async () => {
  server = await serve();
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });
  page = await openPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(url);
  await page.waitForSelector("#rows tr", { state: "attached" });
});
after(async () => { await browser?.close(); server?.close(); });

test("the first screen matches the data", async () => {
  assert.equal(await page.textContent("#headline"), `${published.length} of 55 African countries have published a national AI policy`);
  assert.equal(await page.locator("#map .country").count(), 55);
  assert.equal(await page.locator("#findings > li").count(), 6);
  assert.equal(await page.locator("#years button").count(), published.length);
  await page.click("#more-changes");
  assert.equal(await page.locator("#change-list li").count(), changes.length);
});

test("facts still waiting for a second check are marked", async () => {
  const waiting = countries.filter(c => !c.second_check);
  assert.equal(await page.isVisible("#second-check"), waiting.length > 0);
  if (!waiting.length) return;
  assert.match(await page.textContent("#second-check"), new RegExp(`${55 - waiting.length} of 55`));
  await page.goto(`${url}#${slugify(waiting[0].country)}`);
  await openPanel(waiting[0].country);
  assert.match(await page.textContent("#country"), /second check is still to come/);
  await page.click("#close");
});

test("every view opens from the menu", async () => {
  for (const name of VIEWS) {
    await page.click(`nav .scroll a[href="#${name}"]`);
    await page.waitForFunction(v => document.querySelector("nav [aria-current]").hash === `#${v}`, name);
    assert.deepEqual(await page.locator("[data-view]:not([hidden])").evaluateAll(list => list.map(v => v.dataset.view)), [name]);
  }
  assert.equal(await page.title(), "Method | African AI policy tracker");
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
});

test("the map legend also filters the list", async () => {
  await go("overview");
  await page.click('#keys [data-group="Withdrawn"]');
  assert.equal(await page.locator("#map .country:not(.faded)").count(), 1);
  await page.click("#picked a");
  assert.equal(await page.textContent("#rows button"), "South Africa");
  await page.click("#reset");
  assert.equal(await page.locator("#map .faded").count(), 0);
  assert.equal(await count(), "All 55 countries");
});

test("the map can show other facts", async () => {
  await go("overview");
  await page.selectOption("#layer", "law");
  assert.equal(await page.locator('#map [data-country="kenya"].country').getAttribute("aria-label"), "Kenya: Law adopted");
  const shown = await page.locator("#keys button").evaluateAll(list => Object.fromEntries(list.map(b => [b.dataset.group, Number(b.querySelector("b").textContent)])));
  assert.equal(shown["Law adopted"], context.filter(c => c.data_law === "law").length);
  assert.equal(Object.values(shown).reduce((a, b) => a + b), 55);
  await page.selectOption("#layer", "status");
});

test("AI bills and laws are on the map, in the panel and in the comparison", async () => {
  await page.selectOption("#layer", "ailaw");
  assert.equal(await page.locator('#map [data-country="kenya"].country').getAttribute("aria-label"), "Kenya: Bill or draft text");
  assert.equal(Number(await page.textContent('#keys [data-group="None found"] b')), 55 - new Set(aiLaws.map(l => l.country)).size);
  await page.selectOption("#layer", "status");
  await page.evaluate(() => (location.hash = "kenya"));
  await openPanel("Kenya");
  assert.match(await page.textContent("#part-rules"), /Artificial Intelligence Bill, 2026/);
  await page.evaluate(() => (location.hash = "eritrea"));
  await openPanel("Eritrea");
  assert.match(await page.textContent("#part-rules"), /AI bills and lawsNone found/);
  await page.evaluate(() => (location.hash = "compare-kenya-eritrea"));
  await page.waitForFunction(() => !document.querySelector("#country").open);
  assert.match(await page.textContent("#compare-table"), /AI bills and lawsArtificial Intelligence Bill, 2026/);
});

test("the list can be searched and shown in full", async () => {
  await go("countries");
  await page.fill("#query", "swaziland");
  assert.equal(await count(), "1 of 55 countries");
  await page.fill("#query", "zzzz");
  assert.ok(await page.isVisible("#none"));
  await page.click("#reset");
  await page.selectOption("#group", "law:None found");
  assert.equal(await count(), `${context.filter(c => c.data_law === "none").length} of 55 countries`);
  await page.click("#reset");
  await page.click("#more");
  assert.equal(await page.locator("#rows tr").count(), 55);
});

test("every country opens from its own address", async () => {
  for (const { country } of countries) {
    await page.evaluate(hash => (location.hash = hash), slugify(country));
    await openPanel(country);
  }
  assert.match(await page.title(), /^Zimbabwe \|/);
});

test("closing a country goes back to the view behind it", async () => {
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => location.hash === "#countries" && !document.querySelector("#country").open);
  await go("topics-health");
  await page.click('#topic-panel [data-country="kenya"]');
  await openPanel("Kenya");
  await page.click("#close");
  await page.waitForFunction(() => location.hash === "#topics-health" && document.activeElement.dataset.country === "kenya");
});

test("the map menu is grouped, and its names fit", async () => {
  await go("overview");
  assert.deepEqual(await page.locator("#layer optgroup").evaluateAll(list => list.map(g => g.label)), ["AI policy", "Laws and agreements", "Country figures"]);
  const tooWide = await page.locator("#layer").evaluate(select => {
    const pen = document.createElement("canvas").getContext("2d");
    pen.font = getComputedStyle(select).font;
    return [...select.options].map(o => o.text).filter(text => pen.measureText(text).width > select.clientWidth - 50);
  });
  assert.deepEqual(tooWide, []);
});

test("the buttons in a country's panel go to its parts", async () => {
  await page.evaluate(() => (location.hash = "kenya"));
  await openPanel("Kenya");
  await page.click('[data-part="figures"]');
  await page.waitForFunction(() => document.activeElement.id === "part-figures");
  assert.match(await page.textContent("#part-figures"), /Access to electricity/);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => location.hash === "#overview");
});

test("the map works with the keyboard and the menu", async () => {
  await go("overview");
  await page.focus('#map .country[data-country="ghana"]');
  await page.keyboard.press("Enter");
  await openPanel("Ghana");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement.dataset.country === "ghana");
  await page.selectOption("#jump", "egypt");
  await openPanel("Egypt");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => location.hash === "#overview");
});

test("a country shows its policy's own words, with links to the pages", async () => {
  const name = commitments[0].country, own = commitments.filter(c => c.country === name);
  const found = topics.topics.map(t => topics.policies[name].entries[t.id]).filter(e => e.level !== "none");
  await page.evaluate(hash => (location.hash = hash), slugify(name));
  await openPanel(name);
  assert.equal(await page.locator("#country .own > li").count(), own.length);
  assert.equal(await page.locator("#country .covers blockquote").count(), found.length);
  const first = page.locator("#country .covers dd:has(blockquote)").first();
  await first.locator("summary").click();
  assert.equal(await first.locator("blockquote").innerText(), found[0].quote.join(" … "));
  assert.match(await first.locator("p a").last().getAttribute("href"), new RegExp(`\\.pdf#page=${found[0].page}$`));
  await page.click("#close");
});

test("every topic compares every policy", async () => {
  for (const t of topics.topics) {
    await go(`topics-${t.id}`);
    await page.waitForFunction(question => document.querySelector("#topic-panel h2").textContent === question, t.question);
    assert.equal(await page.locator("#topic-panel li").count(), policies.length);
    const plans = policies.filter(p => topics.policies[p].entries[t.id].level === "plan").length;
    assert.equal(await page.textContent(`[data-topic="${t.id}"] .total`), String(plans));
  }
  await page.click('[data-topic="farming"] [data-policy="zambia"]');
  await page.waitForFunction(() => {
    const { top, bottom } = document.querySelector("#topic-zambia").getBoundingClientRect();
    return location.hash === "#topics-farming" && top > 0 && bottom < innerHeight;
  });
});

test("commitments can be filtered by country, result and year", async () => {
  await go("commitments");
  assert.equal(await page.locator("#commitment-list > ul > li").count(), commitments.length);
  // What is still ahead comes before what has passed.
  const planned = [...new Set(commitments.map(c => c.due.slice(0, 4)))].sort(), thisYear = String(new Date().getFullYear());
  const headings = await page.locator("#commitment-list h2").allTextContents();
  assert.equal(headings[0], `Planned for ${planned.find(year => year >= thisYear) ?? planned.at(-1)}`);
  assert.equal(headings.at(-1), `Planned for ${planned[0]}`);
  await page.selectOption("#commitment-country", "zimbabwe");
  await page.waitForFunction(() => location.hash === "#commitments-zimbabwe");
  const own = commitments.filter(c => c.country === "Zimbabwe");
  assert.equal(await page.textContent("#commitment-count"), `${own.length} of ${commitments.length} commitments`);
  await page.selectOption("#commitment-result", "done");
  assert.equal(await page.locator("#commitment-list > ul > li").count(), own.filter(c => c.result === "done").length);
  await page.selectOption("#commitment-result", "");
  await page.selectOption("#commitment-country", "");
  await page.click('#commitment-years [data-year="2030"]');
  await page.waitForFunction(() => document.activeElement.id === "due-2030");
});

test("the document search finds pages and can be shared", async () => {
  await go("overview");
  await page.fill("#start-query", "facial recognition");
  await page.press("#start-query", "Enter");
  await page.waitForSelector("#text-results mark");
  assert.equal(await page.evaluate(() => location.hash), "#search-facial-recognition");
  assert.match(await page.textContent("#text-status"), /^Found on \d+ pages? in \d+ documents?\.$/);
  await page.fill("#text-query", "القطن");
  await page.waitForFunction(() => location.hash === "#search");
  await page.fill("#text-query", "zzzz");
  await page.waitForFunction(() => /Nothing was found/.test(document.querySelector("#text-status").textContent));
  await go("search-women");
  await page.waitForFunction(() => document.querySelector("#text-query").value === "women" && document.querySelector("#text-results mark"));
  const more = page.locator("[data-more]").first();
  const before = await page.locator("#text-results > li").first().locator("ol li").count();
  await more.click();
  assert.ok(await page.locator("#text-results > li").first().locator("ol li").count() > before);
});

test("a country's own document can be searched", async () => {
  await page.evaluate(() => (location.hash = "libya"));
  await page.click("#search-this");
  await page.waitForFunction(() => document.activeElement.id === "text-query");
  assert.equal(await page.inputValue("#text-country"), "libya");
  await page.fill("#text-query", "health");
  await page.waitForSelector('#text-results [data-country="libya"]');
  assert.equal(await page.locator("#text-results > li").count(), 1);
});

test("compare follows its address", async () => {
  const heads = () => page.locator("#compare-table thead th").allTextContents();
  await go("compare-guinea-bissau-kenya");
  await page.waitForFunction(() => document.querySelector("#compare-1").value === "guinea-bissau");
  assert.deepEqual(await heads(), ["Guinea-Bissau", "Kenya"]);
  await page.selectOption("#compare-3", "ghana");
  await page.waitForFunction(() => location.hash === "#compare-guinea-bissau-kenya-ghana");
  assert.deepEqual(await heads(), ["Guinea-Bissau", "Kenya", "Ghana"]);
  await page.evaluate(() => (location.hash = "lesotho"));
  await page.click('#country a[href="#compare-lesotho"]');
  await page.waitForFunction(() => document.querySelector("#compare-1").value === "lesotho" && !document.querySelector("#country").open);
});

test("the downloads have every record and keep accents", async () => {
  await go("method");
  const files = { "get-countries": 55, "get-topics": policies.length * topics.topics.length, "get-commitments": commitments.length, "get-ai-laws": aiLaws.length };
  for (const [id, rows] of Object.entries(files)) {
    const [download] = await Promise.all([page.waitForEvent("download"), page.click(`#${id}`)]);
    const text = await fs.readFile(await download.path(), "utf8");
    // A line break inside a quoted cell does not start a new record.
    assert.equal(text.replace(/"(?:[^"]|"")*"/g, "x").split("\n").length, rows + 1, id);
    assert.ok(text.startsWith("\ufeff") && text.includes("Côte d'Ivoire"), id);
  }
});

test("nothing is wider than the screen on phones, tablets or computers", async () => {
  for (const width of [360, 390, 720, 1000, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of [...VIEWS, "search-women", "kenya"]) {
      await page.evaluate(hash => (location.hash = hash), name);
      await page.waitForTimeout(60);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${name} at ${width}px`);
      const panel = await page.evaluate(() => { const d = document.querySelector("#country"); return d.scrollWidth - d.clientWidth; });
      assert.equal(panel, 0, `country panel at ${width}px`);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
});

test("the page still works when the extra files are missing", async () => {
  const basic = await openPage();
  await basic.route(/data\/(topics|commitments|texts|context|changes|ai-laws)\.json/, route => route.fulfill({ status: 404 }));
  await basic.goto(`${url}#kenya`);
  await basic.waitForSelector("#country[open]");
  await basic.keyboard.press("Escape");
  assert.deepEqual(await basic.locator("nav .scroll a:visible").allTextContents(), ["Overview", "Countries", "Compare", "Method"]);
  assert.equal(await basic.locator("#map .country").count(), 55);
  await basic.close();
});

test("the page ran without errors", () => assert.deepEqual(errors, []));
