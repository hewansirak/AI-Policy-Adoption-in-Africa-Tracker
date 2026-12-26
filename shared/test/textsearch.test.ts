import { expect, test } from "vitest";
import { fold, parseQuery, prepare, searchTexts } from "../src/index.js";
import { texts } from "../src/data.js";
import { pages } from "../src/texts.js";

const documents = texts.map(t => prepare(t, pages[t.id] ?? []));
const search = (query: string) => searchTexts(documents, parseQuery(query)).map(t => t.country);

test("every document is there, page by page", () => {
  for (const d of documents) {
    expect(d.content, d.country).toHaveLength(d.pages);
    expect(d.content.every((page, i) => page.length === d.folded[i]?.length), d.country).toBe(true);
  }
});

test("the search works across languages", () => {
  const women = search("women");
  expect(women).toEqual(expect.arrayContaining(["Ghana", "Senegal", "Mozambique", "Ethiopia"]));
  for (const same of ["femmes", "mulheres", "المرأة", "ሴቶች"]) expect(search(same).sort(), same).toEqual([...women].sort());
  expect(fold("Ḥélène Ûñ ኀይል أحمد")).toBe("helene un ሀይል احمد");
});

test("the search finds words, phrases and endings", () => {
  const text = prepare({ country: "Test" }, ["Contents … 1 … 2 … 3 … 4 … 5 … 6 drones", "The AI Act and the act of using drones.", "An actor and a drone. AI."]);
  const found = (query: string) => searchTexts([text], parseQuery(query))[0]?.found ?? [];
  const on = (query: string) => found(query).map(f => f.page);
  expect(on("drone"), "contents pages go last").toEqual([2, 3, 1]);
  expect(on("AI act"), "short words match in full").toEqual([2]);
  expect(on('"act of using"')).toEqual([2]);
  expect(on('"using act"')).toEqual([]);
  expect(on("(.*")).toEqual([]);
  const pieces = found("drones").find(f => f.page === 2)?.pieces ?? [];
  expect(pieces.filter(p => p.hit).map(p => p.text)).toEqual(["drones"]);
  expect(pieces.map(p => p.text).join("")).toBe("The AI Act and the act of using drones.");
});
