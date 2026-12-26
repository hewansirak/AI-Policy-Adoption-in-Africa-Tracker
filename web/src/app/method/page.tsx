import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AGREEMENTS, AI_LAWS, CHECKS, FIGURES, LEVELS, RESULTS, STATUSES, type Colour, type MarkKind } from "@tracker/shared";
import { Mark } from "@/components/labels";
import { PageHead } from "@/components/page-head";
import { countries } from "@/lib/data";
import { BACKGROUND } from "@/lib/palette";
import { BUTTON, LINK, SUBHEADING, WIDE } from "@/lib/styles";

export const metadata: Metadata = { title: "Method", description: "What the labels mean, how each fact was checked, what is missing, and where to get the data." };

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} className="grid scroll-mt-20 gap-x-16 gap-y-5 border-t border-ink py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
    <h2 className={SUBHEADING}>{title}</h2>
    <div className="max-w-[72ch] space-y-5">{children}</div>
  </section>
);

const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className={LINK}>{children}</a>;
const List = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-2.5 pl-5 marker:text-soft">{children}</ul>;

interface Label {
  name: ReactNode;
  meaning: ReactNode;
  colour?: Colour;
  mark?: MarkKind;
}

const Meanings = ({ labels }: { labels: Label[] }) => (
  <dl className="space-y-4">
    {labels.map((l, i) => (
      <div key={i}>
        <dt className="flex items-center gap-2.5 font-semibold">
          {l.colour && <i className={`size-3.5 shrink-0 rounded-[4px] ring-1 ring-soft/40 ${BACKGROUND[l.colour]}`} />}
          {l.mark && <Mark kind={l.mark} />}{l.name}
        </dt>
        <dd className="mt-0.5">{l.meaning}</dd>
      </div>
    ))}
  </dl>
);

const indicator = (code: string) => `https://data.worldbank.org/indicator/${code}`;
const FILES = [["countries", "Countries"], ["topics", "Topics"], ["commitments", "Commitments"], ["ai-laws", "AI bills and laws"]] as const;
const API = [
  ["/api/countries", "every country, with its laws and figures"],
  ["/api/countries/kenya", "one country"],
  ["/api/topics", "what each policy says, by topic"],
  ["/api/commitments", "commitments and their results"],
  ["/api/ai-laws", "AI bills and laws"],
  ["/api/changes", "what changed recently"],
  ["/api/search?q=women", "search inside the documents"],
] as const;

export default function Method() {
  const results = Object.entries(RESULTS).filter(([id]) => id !== "unchecked").map(([, result]) => result);
  return (
    <>
      <PageHead title="How this tracker works" lead="What the labels mean, how each fact was checked, what is missing, and where to get the data." />
      <div className={`${WIDE} pb-16`}>
        <Section id="statuses" title="What each status means"><Meanings labels={STATUSES} /></Section>
        <Section id="checks" title="How each country was checked">
          <Meanings labels={CHECKS.map(c => ({ name: `${c.name}: ${countries.filter(x => x.check_level === c.name).length}`, meaning: `${c.unverified ? "Not yet verified. " : ""}${c.meaning}` }))} />
        </Section>
        <Section id="topics" title="Topics">
          <p>Each document was read in full with AI, which drafted the summaries. A script then checked that every original quote is on the page it names. No outside expert has reviewed the summaries, so read the original words before you quote one.</p>
          <Meanings labels={Object.values(LEVELS)} />
        </Section>
        <Section id="commitments" title="Commitments">
          <p>A commitment is listed when the policy gives both a result that can be checked and a date. It is a selection, not every target. “First 100 days” and similar words are counted from the launch, and “by 2027” lasts until 31 December 2027. Public sources were searched for each one whose date has passed. The list helps readers follow the plans. It does not score governments.</p>
          <Meanings labels={results} />
        </Section>
        <Section id="ai-laws" title="AI bills and laws">
          <p>These are laws, bills and drafts about AI, or with a part on AI. Two kinds of text are left out: general laws on data or cybercrime, and decrees that only create an AI council, agency or institute. A public source was opened for each one. The list may not be complete, and it does not judge the texts.</p>
          <Meanings labels={Object.values(AI_LAWS)} />
        </Section>
        <Section id="search" title="Document search">
          <p>The text was taken from the published files by script. Headers and page numbers were removed, and words split across lines were joined. Page numbers count from the first page of the file. Mozambique&apos;s draft is a Word file, so its page numbers are approximate.</p>
          <p>Some browsers, such as Safari on iPhone, open a PDF at its first page. The page number tells you where to go.</p>
        </Section>
        <Section id="limits" title="Limits">
          <List>
            <li>This covers national AI strategies and policies, and bills and laws about AI itself. Digital strategies appear only in notes.</li>
            <li>Many statuses rest on news reports. Open the source before you quote one.</li>
            <li>“None found” is not proof that no policy exists.</li>
            <li>Three texts are not final policies: Mozambique and Tanzania are drafts, and South Africa&apos;s draft was withdrawn. Rwanda and Senegal published summaries.</li>
            <li>The list has the 55 member states of the African Union. They include the Sahrawi Republic; the United Nations lists Western Sahara as a Non-Self-Governing Territory, and Morocco regards it as part of Morocco.</li>
          </List>
        </Section>
        <Section id="data" title="Get the data">
          <p>These are the same records the site uses. If you quote them, please name this tracker and the date.</p>
          <p className="flex flex-wrap gap-3">{FILES.map(([id, name]) => <a key={id} download href={`/api/downloads/${id}.csv`} className={BUTTON}>{name} (CSV)</a>)}</p>
          <p>Programs can read the same records as JSON:</p>
          <ul className="space-y-2">{API.map(([href, what]) => <li key={href}><Out href={href}>{href}</Out>: {what}</li>)}</ul>
        </Section>
        <Section id="figures" title="Sources for the figures">
          <List>
            <li>Population and internet use: <Out href={indicator("IT.NET.USER.ZS")}>World Bank</Out></li>
            <li>World Bank, latest year for each country: {FIGURES.map((f, i) => <span key={f.id}>{i > 0 && (i === FIGURES.length - 1 ? " and " : ", ")}<Out href={indicator(f.code)}>{f.name.charAt(0).toLowerCase() + f.name.slice(1)}</Out></span>)}</li>
            <li>Data protection laws: <Out href="https://www.africadataprotection.org/en/laws.html">Africa Data Protection</Out>, with newer laws linked on each country</li>
            <li>Malabo Convention: <Out href="https://au.int/sites/default/files/treaties/29560-sl-AFRICAN_UNION_CONVENTION_ON_CYBER_SECURITY_AND_PERSONAL_DATA_PROTECTION_0.pdf">African Union list of 2 February 2026</Out></li>
            <li>Map shapes: <Out href="https://www.naturalearthdata.com/">Natural Earth</Out></li>
          </List>
        </Section>
        <Section id="agreements" title="International AI agreements">
          <Meanings labels={AGREEMENTS.map(a => ({ name: a.name, meaning: <>{a.note} {a.sources.map(([name, url], i) => <span key={url}>{i > 0 && ", "}<Out href={url}>{name}</Out></span>)}.</> }))} />
        </Section>
        <Section id="others" title="Other trackers and studies">
          <List>
            <li><Out href="https://www.aipolicy.africa/country-profiles">Lawyers Hub country profiles</Out>, also used for the regions</li>
            <li><Out href="https://aipolicytracker.org/ai-regulation-africa">AI Policy Tracker: Africa</Out></li>
            <li><Out href="https://imiel.dev/explore/ai-in-africa-2026/">AI in Africa 2026</Out> (imiel.dev)</li>
            <li><Out href="https://africa-ai-governance.info/explorer">Africa AI Governance Hub</Out></li>
            <li><Out href="https://oecd.ai/en/dashboards/policy-initiatives">OECD.AI Policy Navigator</Out></li>
            <li><Out href="https://corpus.data-landscapers.io/topics/gov-policy/gov-policy-monthly.html">Data Landscapers</Out></li>
            <li><Out href="https://www.levellers.ai/">Levellers</Out></li>
            <li><Out href="https://arxiv.org/abs/2612.30751">An Analysis of National AI Strategies in Africa</Out>, by Abdullahi, Alayande and Adeleke (2026)</li>
          </List>
        </Section>
      </div>
    </>
  );
}
