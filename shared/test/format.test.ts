import { expect, test } from "vitest";
import { citation, dueBy, formatDate, formatPeople, lastDay, linkParts, listWords, pageLink, pageParts, resultOf, slugify, toCsv, today } from "../src/index.js";
import { countries } from "../src/data.js";

test("dates, numbers and lists read well", () => {
  expect(formatDate("2026-04-09")).toBe("9 April 2026");
  expect(formatDate("2026-04")).toBe("April 2026");
  expect(formatDate("")).toBe("");
  expect(formatPeople(57532493)).toBe("57.5 million");
  expect(formatPeople(132779)).toBe("132,779");
  expect(listWords(["a", "b", "c"])).toBe("a, b and c");
  expect(listWords(["data and privacy", "law", "jobs"])).toBe("data and privacy, law, and jobs");
});

test("due dates cover the whole year or month", () => {
  expect(lastDay("2027")).toBe("2027-12-31");
  expect(lastDay("2028-02")).toBe("2028-02-29");
  expect(lastDay("2027-04-24")).toBe("2027-04-24");
  expect(dueBy("2027")).toBe("by the end of 2027");
  expect(today(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  const c = { result: "notdue", due: "2026-12" } as const;
  expect(resultOf(c, "2026-12-31")).toBe("notdue");
  expect(resultOf(c, "2027-01-01")).toBe("unchecked");
  expect(resultOf({ ...c, result: "done" }, "2027-01-01")).toBe("done");
});

test("every country has its own address", () => {
  expect(slugify("São Tomé and Príncipe")).toBe("sao-tome-and-principe");
  expect(slugify("Côte d'Ivoire")).toBe("cote-d-ivoire");
  expect(new Set(countries.map(c => c.slug)).size).toBe(55);
});

test("links go to the site and the page they name", () => {
  expect(linkParts("See https://www.unesco.org/a (UN)")).toEqual([{ text: "See " }, { text: "unesco.org", href: "https://www.unesco.org/a" }, { text: " (UN)" }]);
  expect(linkParts("javascript:alert(1)")).toEqual([{ text: "javascript:alert(1)" }]);
  expect(pageLink("https://a.org/x.pdf", 7)).toBe("https://a.org/x.pdf#page=7");
  expect(pageLink("https://a.org/x/", 7)).toBe("https://a.org/x/");
  const to = (page: number, text: string) => ({ text, href: `https://a.org/x.pdf#page=${page}` });
  expect(pageParts("A fund. Pages 5 and 6 add tax breaks.", "https://a.org/x.pdf"))
    .toEqual([{ text: "A fund. " }, to(5, "Pages 5"), { text: " and " }, to(6, "6"), { text: " add tax breaks." }]);
});

test("citations and CSV files are written correctly", () => {
  expect(citation({ country: "Kenya", slug: "kenya", status: "Published", last_checked: "2026-12-23" }, "https://a.org"))
    .toBe('"Kenya." African AI policy tracker. Status: Published. Last checked 23 December 2026. https://a.org/countries/kenya');
  expect(toCsv([{ a: 'say "hi"', b: "x,y" }])).toBe('a,b\n"say ""hi""","x,y"');
});
