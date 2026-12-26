import http from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "vitest";
import { findProblems, readData, toCheckAgain } from "../check-data.ts";
import { checkLink, collectLinks, compare, toMarkdown } from "../check-links.ts";

const data = readData();

test("the published data has no problems", () => expect(findProblems(data)).toEqual([]));

test("bad records are caught", () => {
  // The records below break their types on purpose.
  const broken = structuredClone(data) as any;
  const kenya = (list: { country: string }[]) => list.find(x => x.country === "Kenya") as Record<string, unknown>;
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
  ]) expect(problems).toContain(text);
});

test("commitments that fall due are listed", () => {
  expect(toCheckAgain(data, "2036-01-01").length).toBeGreaterThan(toCheckAgain(data, "2027-01-01").length);
});

test("the link checker covers every kind of link", () => {
  const links = collectLinks(data);
  expect([...links.values()].filter(l => l.policy)).toHaveLength(data.countries.filter(c => c.policy_text_url).length);
  const evidence = data.commitments.find(c => c.evidence?.length)?.evidence?.[0]?.url;
  for (const url of [data.changes[0]?.source_url, data.context[0]?.data_law_url, evidence, data["ai-laws"][0]?.sources[0]?.url]) expect(links.has(url ?? ""), url).toBe(true);
});

test("the link checker tells broken, changed and unclear apart", async () => {
  const server = http.createServer((request, response) => {
    const status = { "/gone": 404, "/refused": 403 }[request.url ?? ""] ?? 200;
    response.writeHead(status, { "content-type": request.url === "/page" ? "text/html" : "application/pdf" }).end("hello");
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  const at = (path: string) => `http://localhost:${port}${path}`;
  const urls = ["/gone", "/refused", "/policy", "/page"].map(at);
  const results = Object.fromEntries(await Promise.all(urls.map(async url => [url, await checkLink(url)] as const)));
  server.close();
  expect(urls.map(u => results[u]?.state)).toEqual(["broken", "unclear", "ok", "ok"]);
  expect(results[at("/page")]?.fingerprint).toBeUndefined();
  const links = new Map(urls.map(url => [url, { country: "Test", policy: true }]));
  const report = compare(links, results, { [at("/policy")]: { fingerprint: "old" } });
  expect([report.broken.length, report.unclear.length, report.changed.length]).toEqual([1, 1, 1]);
  expect(toMarkdown(report)).toMatch(/Broken links/);
  expect(toMarkdown({ ...report, due: ["Kenya: a task (2027)"] })).toMatch(/now due[^]*- Kenya: a task/);
  expect(toMarkdown({ broken: [], changed: [], unclear: [] })).toMatch(/All links work/);
});
