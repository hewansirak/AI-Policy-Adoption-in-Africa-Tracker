// Opens every link in the data, and reports the ones that are broken or changed.
// It also lists the commitments that have fallen due since they were last checked.
// Run: npm run links
// The last result for each link is kept in data/link-status.json, so a policy
// that is quietly replaced shows up as "changed" on the next run.
import crypto from "node:crypto";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { readData, toCheckAgain, type Data } from "./check-data.ts";

const FILE = new URL("../data/link-status.json", import.meta.url);
const TIMEOUT = 30_000, AT_ONCE = 6;

interface Link {
  country: string;
  /** Whether it leads to a policy text. */
  policy: boolean;
}

interface LinkResult {
  state: "ok" | "broken" | "unclear";
  detail?: string;
  /** Changes when the file behind the link changes. */
  fingerprint?: string;
}

interface LinkReport {
  broken: string[];
  changed: string[];
  unclear: string[];
  due?: string[];
}

/** Every link in the data, with the country it belongs to. A link that is used twice is opened once. */
export function collectLinks({ countries, context, changes, topics, commitments, "ai-laws": laws }: Data): Map<string, Link> {
  const links = new Map<string, Link>();
  const add = (url: string | undefined, country: string, policy = false) => { if (url && !links.get(url)?.policy) links.set(url, { country, policy }); };
  for (const c of countries) {
    add(c.source_url, c.country);
    add(c.policy_text_url, c.country, true);
    for (const url of c.notes.match(/https:\/\/[^\s)]+/g) || []) add(url, c.country);
  }
  for (const c of context) add(c.data_law_url, c.country);
  for (const c of changes) add(c.source_url, c.country);
  for (const [name, policy] of Object.entries(topics.policies)) for (const entry of Object.values(policy.entries)) add(entry.reported?.url, name);
  for (const c of commitments) for (const e of c.evidence || []) add(e.url, c.country);
  for (const l of laws) for (const s of l.sources) add(s.url, l.country);
  return links;
}

/** "ok", "broken" (the page is gone) or "unclear" (the site refused or did not answer). */
export async function checkLink(url: string): Promise<LinkResult> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), headers: { "user-agent": "Mozilla/5.0 (link checker)" } });
    if (response.status === 404 || response.status === 410) return { state: "broken", detail: `HTTP ${response.status}` };
    if (!response.ok) return { state: "unclear", detail: `HTTP ${response.status}` };
    const body = Buffer.from(await response.arrayBuffer());
    // Web pages change all the time, so only documents get a fingerprint.
    const isDocument = !(response.headers.get("content-type") || "").includes("html");
    return { state: "ok", fingerprint: isDocument ? crypto.createHash("sha256").update(body).digest("hex") : undefined };
  } catch (error) {
    const { name, cause } = error as Error & { cause?: { code?: string } };
    return { state: "unclear", detail: cause?.code ?? name };
  }
}

/** Compares today's results with the last ones and sorts them into groups. */
export function compare(links: Map<string, Link>, results: Record<string, LinkResult>, previous: Record<string, Partial<LinkResult>>): LinkReport {
  const report: LinkReport = { broken: [], changed: [], unclear: [] };
  for (const [url, link] of links) {
    const now = results[url], before = previous[url];
    if (!now) continue;
    const line = `${link.country}: ${url}${now.detail ? ` (${now.detail})` : ""}`;
    if (now.state !== "ok") report[now.state].push(line);
    else if (link.policy && before?.fingerprint && now.fingerprint && before.fingerprint !== now.fingerprint) report.changed.push(line);
  }
  return report;
}

export function toMarkdown(report: LinkReport): string {
  const section = (title: string, lines: string[] = []) => (lines.length ? `## ${title}\n\n${lines.map(l => `- ${l}`).join("\n")}\n` : "");
  return [
    section("Commitments that are now due (look for a result)", report.due),
    section("Broken links", report.broken),
    section("Policy files that changed since the last check", report.changed),
    section("Could not be checked (the site refused or did not answer)", report.unclear),
  ].filter(Boolean).join("\n") || "All links work, no policy file has changed and nothing new is due.\n";
}

async function run() {
  const data = readData(), links = collectLinks(data);
  const previous = (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {}) as Record<string, LinkResult>;
  const queue = [...links.keys()], results: Record<string, LinkResult> = {};
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let url: string | undefined; (url = queue.shift()); ) results[url] = await checkLink(url);
  }));
  const report = compare(links, results, previous);
  report.due = toCheckAgain(data).map(c => `${c.country}: ${c.commitment} (${c.due})`);
  // Keep the old fingerprint when a site could not be reached this time.
  const saved = Object.fromEntries([...links.keys()].sort().map(url => [url, { state: results[url]?.state, fingerprint: results[url]?.fingerprint ?? previous[url]?.fingerprint }]));
  fs.writeFileSync(FILE, `${JSON.stringify(saved, null, 1)}\n`);
  const text = toMarkdown(report);
  console.log(text);
  if (process.env.REPORT_FILE) fs.writeFileSync(process.env.REPORT_FILE, text);
  process.exitCode = report.broken.length || report.changed.length || report.due.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
