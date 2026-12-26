import type { Metadata } from "next";
import { listFacts, topicWords } from "@tracker/shared";
import { CountryList } from "@/components/country-list";
import { CountryLink, Linked, Status } from "@/components/labels";
import { PageHead } from "@/components/page-head";
import { countries, topics } from "@/lib/data";
import { HEADING, WIDE } from "@/lib/styles";

export const metadata: Metadata = { title: "Countries", description: `Search ${countries.length} African countries by name, document or topic, and filter them by AI policy status, laws, region and date.` };

export default function Countries() {
  const disputed = countries.filter(c => c.trackers_disagree === "Yes");
  return (
    <>
      <PageHead title="Find a country" lead="Search by name, document or topic. Open a country for its sources, commitments and the policy's own words." />
      <section className={`${WIDE} pb-20 md:pb-28`}><CountryList countries={countries.map(listFacts)} topics={topicWords(topics)} /></section>
      <section className="border-t border-line py-20 md:py-28">
        <div className={WIDE}>
          <h2 className={HEADING}>Sources disagree on {disputed.length} countries</h2>
          <p className="mt-5 max-w-[60ch] text-lg text-soft">One source says a strategy is in place and another says it is not. Often one of the pages is just out of date.</p>
          <ul className="mt-12 gap-x-16 lg:columns-2">
            {disputed.map(c => (
              <li key={c.slug} className="break-inside-avoid border-t border-line py-5 wrap-anywhere">
                <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><span className="text-lg"><CountryLink name={c.country} /></span><Status name={c.status} /></p>
                <p className="mt-2"><Linked>{c.notes}</Linked></p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
