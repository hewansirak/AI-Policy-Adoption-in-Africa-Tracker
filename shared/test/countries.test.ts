import { expect, test } from "vitest";
import { filterCountries, findings, inGroup, matchingTopics, NO_FILTERS, ownLaws, publishedByYear, comingUp, lastDay, type AiLaw, type Filters, type Topics } from "../src/index.js";
import { aiLaws, commitments, countries, topics } from "../src/data.js";

const find = (change: Partial<Filters>) => filterCountries(countries, { ...NO_FILTERS, ...change }, topics).map(c => c.country);
const published = countries.filter(c => c.status === "Published");

test("search ignores accents and knows other names", () => {
  expect(find({ query: "cote d'iv" })).toEqual(["Côte d'Ivoire"]);
  expect(find({ query: "Ivory Coast" })[0]).toBe("Côte d'Ivoire");
  expect(find({ query: "Swaziland" })[0]).toBe("Eswatini");
  expect(find({ query: "niger" })[0]).toBe("Nigeria");
  expect(find({ query: "STRATÉGIE" })).toContain("Benin");
  expect(find({ query: "Artificial Intelligence Bill, 2026" })).toContain("Kenya");
  expect(find({ query: "zzzz" })).toEqual([]);
});

test("filters work alone and together", () => {
  expect(find({})).toHaveLength(55);
  expect(find({ group: "status:Published" })).toHaveLength(published.length);
  expect(find({ group: "law:Law adopted" })).toHaveLength(countries.filter(c => c.data_law === "law").length);
  expect(find({ group: "status:Published", region: "East" })).toContain("Kenya");
  expect(find({ sort: "name" })[0]).toBe("Algeria");
  expect(find({ sort: "people" })[0]).toBe("Nigeria");
  expect(find({ disagree: true }).length).toBeGreaterThan(0);
  const [first] = countries;
  expect(first && inGroup({ ...first, internet: 79.6 }, "internet:80% or more")).toBe(true);
});

test("search reaches topic summaries", () => {
  const small: Topics = { topics: [{ id: "health", name: "Health", question: "" }], policies: { Kenya: { read_on: "", entries: { health: { level: "plan", text: "Trains nurses", page: 3 } } } } };
  expect(filterCountries(countries, { ...NO_FILTERS, query: "nurses" }, small).map(c => c.country)).toEqual(["Kenya"]);
  expect(matchingTopics("Kenya", "nurses", small)[0]?.name).toBe("Health");
});

test("each country gets its own AI bills and laws, furthest first", () => {
  const law = (country: string, stage: AiLaw["stage"]) => ({ country, stage }) as AiLaw;
  expect(ownLaws("A", [law("A", "planned"), law("B", "bill"), law("A", "law"), law("A", "bill")]).map(l => l.stage)).toEqual(["law", "bill", "planned"]);
  expect(countries.filter(c => c.ai_stage !== "none")).toHaveLength(new Set(aiLaws.map(l => l.country)).size);
});

test("the agreements and figures match what was collected", () => {
  expect((["kigali", "delhi", "waico"] as const).map(id => countries.filter(c => c[id]).length)).toEqual([49, 12, 14]);
  const sahrawi = countries.find(c => c.country === "Sahrawi Republic");
  expect([sahrawi?.population, sahrawi?.electricity, sahrawi?.kigali]).toEqual([null, null, false]);
  expect(countries.every(c => c.country === "Sahrawi Republic" || Number(c.electricity) > 0)).toBe(true);
});

test("the key findings add up", () => {
  const people = (list: typeof countries) => list.reduce((n, c) => n + (c.population ?? 0), 0);
  const all = findings({ countries, topics, commitments }, "2026-12-26");
  expect(all.map(f => f.id)).toEqual(["status", "topics", "commitments", "ailaw", "law", "kigali", "internet"]);
  expect(all[0]?.title).toMatch(new RegExp(`^${Math.round((100 * people(published)) / people(countries))}% of Africans`));
  expect(all[2]?.title).toMatch(/^2030 is the year to watch/);
  for (const f of all) {
    expect(f.places).toHaveLength(55);
    expect(f.keys.reduce((n, k) => n + k.count, 0), f.id).toBe(55);
  }
  expect(publishedByYear(countries).flatMap(y => y.countries)).toHaveLength(published.length);
  expect(comingUp(commitments, "2026-12-26").every(c => lastDay(c.due) >= "2026-12-26")).toBe(true);
});
