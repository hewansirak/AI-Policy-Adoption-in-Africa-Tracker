// Two or three countries side by side.
import Link from "next/link";
import type { ReactNode } from "react";
import { AGREEMENTS, AI_LAWS, byName, CONVENTION, documentTitle, FIGURES, formatDate, formatPeople, isUnverified, LAWS, LEVELS, plural, type Country } from "@tracker/shared";
import { commitments, countries, topics } from "@/lib/data";
import { LINK, SUBHEADING, WIDE } from "@/lib/styles";
import { ComparePickers } from "./compare-pickers";
import { CountryLink, Linked, Status, TopicText } from "./labels";
import { PageHead } from "./page-head";

type Row = [name: string, cell: (c: Country) => ReactNode];

const soft = (text: string) => <span className="text-soft">{text}</span>;

const POLICY: Row[] = [
  ["Status", c => <Status name={c.status} />],
  ["Document", c => documentTitle(c) || soft("None found")],
  ["What happened", c => <Linked>{c.event}</Linked>],
  ["Latest date", c => formatDate(c.key_date) || soft("None found")],
  ["Policy text", c => (c.policy_text_url ? <a href={c.policy_text_url} className={LINK}>{c.text?.kind ?? "Open the text"}</a> : soft("None found"))],
  ["Checked", c => (isUnverified(c) ? "Not yet verified" : c.check_level)],
  ["Good to know", c => (c.notes ? <Linked>{c.notes}</Linked> : soft("Nothing to add"))],
  ["Commitments with a target date", c => {
    const count = commitments.filter(x => x.country === c.country).length;
    return count ? <Link href={`/commitments?country=${c.slug}`} className={LINK}>{plural(count, "commitment")}</Link> : soft("None listed");
  }],
];

const TOPICS: Row[] = topics.topics.map(t => [t.name, c => {
  const entry = topics.policies[c.country]?.entries[t.id];
  if (!entry) return soft("No policy text read");
  return entry.level === "none" ? soft(LEVELS.none.name) : <TopicText entry={entry} url={c.policy_text_url} language={c.text?.language} />;
}]);

const RULES: Row[] = [
  ["AI bills and laws", c => (c.ai_laws.length ? c.ai_laws.map(l => <span key={l.name} className="block not-first:mt-2">{l.name}<br />{soft(AI_LAWS[l.stage].name)}</span>) : soft(AI_LAWS.none.name))],
  ["Data protection law", c => <>{LAWS[c.data_law]}{c.data_law_name && <><br />{soft(c.data_law_name)}</>}</>],
  ["African Union data convention", c => CONVENTION[c.malabo]],
  ...AGREEMENTS.map((a): Row => [a.name, c => (c[a.id] ? a.yes : soft(a.no))]),
];

const NUMBERS: Row[] = [
  ["Population", c => (c.population ? `${formatPeople(c.population)} in ${c.population_year}` : soft("No figure"))],
  ["Internet use", c => (c.internet === null ? soft("No figure") : `${Math.round(c.internet)}% of people in ${c.internet_year}`)],
  ...FIGURES.map((f): Row => [f.name, c => {
    const value = c[f.id];
    return value === null ? soft("No figure") : `${f.say(value)} in ${c[`${f.id}_year`]}`;
  }]),
];

export function Comparison({ chosen }: { chosen: Country[] }) {
  const parts: [string, Row[]][] = [
    ["The policy", POLICY],
    ["What each policy says", chosen.some(c => topics.policies[c.country]) ? TOPICS : []],
    ["Laws and agreements", RULES],
    ["Country figures", NUMBERS],
  ];
  return (
    <>
      <PageHead title="Compare countries" lead="The address changes with your choice, so you can send a comparison to someone.">
        <ComparePickers options={[...countries].sort(byName).map(c => ({ slug: c.slug, name: c.country }))} chosen={chosen.map(c => c.slug)} />
      </PageHead>
      <div className={`${WIDE} pb-24`}>
        <table className="w-full table-fixed border-separate border-spacing-0 max-md:block">
          <thead className="max-md:hidden">
            <tr>
              <td className="sticky top-18 z-10 w-[17%] border-b border-ink bg-page" />
              {chosen.map(c => <th key={c.slug} scope="col" className="sticky top-18 z-10 border-b border-ink bg-page py-4 pr-8 text-left text-xl font-normal"><CountryLink name={c.country} /></th>)}
            </tr>
          </thead>
          {parts.filter(([, rows]) => rows.length).map(([heading, rows]) => (
            <tbody key={heading} className="max-md:block">
              <tr className="max-md:block"><th colSpan={chosen.length + 1} scope="colgroup" className={`pt-14 pb-5 text-left max-md:block ${SUBHEADING}`}>{heading}</th></tr>
              {rows.map(([name, cell]) => (
                <tr key={name} className="align-top max-md:block max-md:border-t max-md:border-line max-md:py-5">
                  <th scope="row" className="border-line pr-6 text-left font-normal text-soft max-md:mb-2 max-md:block max-md:text-lg max-md:font-semibold max-md:text-ink md:border-t md:py-4">{name}</th>
                  {chosen.map(c => (
                    <td key={c.slug} className="border-line wrap-anywhere max-md:mt-2 max-md:grid max-md:grid-cols-[6.5rem_minmax(0,1fr)] max-md:gap-x-4 md:border-t md:py-4 md:pr-8">
                      <span className="text-[15px] text-soft md:hidden">{c.country}</span><div>{cell(c)}</div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}
