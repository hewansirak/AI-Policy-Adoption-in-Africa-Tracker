import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, expect, test } from "vitest";
import { aiLaws, commitments, countries, topics } from "@tracker/shared/data";
import { AppModule } from "../src/app.module.js";
import type { SearchAnswer } from "../src/search/search.service.js";
import { setUp } from "../src/set-up.js";

let app: INestApplication;
const get = (address: string) => request(app.getHttpServer()).get(`/api${address}`);
// A line break inside a quoted cell does not start a new record.
const rows = (csv: string) => csv.replace(/"(?:[^"]|"")*"/g, "x").split("\n").length - 1;

beforeAll(async () => {
  app = setUp((await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication());
  await app.init();
});
afterAll(() => app.close());

test("the API says what it has, and every address on the list works", async () => {
  const { body } = await get("").expect(200);
  for (const address of [...body.records, body.search, ...body.downloads]) await get(address.replace("/api", "")).expect(200);
});

test("countries can be read, together or alone", async () => {
  expect((await get("/countries").expect(200)).body).toHaveLength(countries.length);
  const { body, headers } = await get("/countries/cote-d-ivoire").expect(200);
  expect(body).toMatchObject({ country: "Côte d'Ivoire", status: "Published" });
  expect(headers["cache-control"]).toContain("s-maxage");
  await get("/countries/atlantis").expect(404);
});

test("the search finds pages in every language", async () => {
  const answer = (await get("/search?q=women").expect(200)).body as SearchAnswer;
  expect(answer.also).toContain("mulher");
  expect(answer.pages).toBe(answer.results.reduce((n, r) => n + r.found.length, 0));
  expect(answer.results.length + answer.missing.length).toBe(18);
  expect((await get(`/search?q=${encodeURIComponent("ሴቶች")}`)).body.pages).toBe(answer.pages);
  const libya = (await get("/search?q=health&country=libya").expect(200)).body as SearchAnswer;
  expect(libya.results.map(r => r.slug)).toEqual(["libya"]);
});

test("searches that cannot work are refused with a reason", async () => {
  for (const wrong of ["", "?q=", "?q=%20", "?q=a&q=b", `?q=${"a".repeat(201)}`, "?q=women&country=atlantis"]) {
    const { body } = await get(`/search${wrong}`).expect(400);
    expect(body.message, wrong).toBeTruthy();
  }
});

test("the downloads have every record and keep accents", async () => {
  const files = { countries: 55, topics: Object.keys(topics.policies).length * topics.topics.length, commitments: commitments.length, "ai-laws": aiLaws.length };
  for (const [id, count] of Object.entries(files)) {
    const { text, headers } = await get(`/downloads/${id}.csv`).expect(200);
    expect(rows(text), id).toBe(count);
    expect(text.startsWith("\ufeff") && text.includes("Côte d'Ivoire"), id).toBe(true);
    expect(headers["content-disposition"]).toMatch(/attachment; filename="african-ai-.*\.csv"/);
  }
  expect(rows((await get("/downloads/countries.csv?group=status:Withdrawn")).text)).toBe(1);
  await get("/downloads/constructor.csv").expect(404);
});
