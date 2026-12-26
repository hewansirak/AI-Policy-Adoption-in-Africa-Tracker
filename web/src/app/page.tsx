import Link from "next/link";
import { Suspense } from "react";
import { comingUp, dueBy, findings, formatDate, listWords, mapFacts, plural, publishedByYear, type Change } from "@tracker/shared";
import { ExploreMap, MapAndKey } from "@/components/explore-map";
import { Story } from "@/components/story";
import { changes, commitments, countries, day, shapes, topics } from "@/lib/data";
import { HEADING, LINK, WIDE } from "@/lib/styles";

export const revalidate = 86_400;

const FIRST_CHANGES = 6, NEXT = 6;

function CountryLink({ name }: { name: string }) {
  const country = countries.find(c => c.country === name);
  return country ? <Link href={`/countries/${country.slug}`} className={LINK}>{name}</Link> : <b className="font-semibold">{name}</b>;
}

const Dated = ({ date, label, children }: { date: string; label: string; children: React.ReactNode }) => (
  <li className="grid gap-x-6 gap-y-1 border-t border-line py-5 sm:grid-cols-[9.5rem_1fr]">
    <time dateTime={date} className="text-sm/7 text-soft">{label}</time>
    <div>{children}</div>
  </li>
);

const News = ({ change }: { change: Change }) => (
  <Dated date={change.date} label={formatDate(change.date)}>
    <CountryLink name={change.country} />
    <p className="mt-1.5">{change.text} <a href={change.source_url} className={LINK}>Source</a></p>
  </Dated>
);

export default function Home() {
  const inOrder = shapes.map(s => countries.find(c => c.country === s.name)).filter(c => c !== undefined);
  const published = countries.filter(c => c.status === "Published").length;
  const waiting = countries.filter(c => !c.second_check).map(c => c.country);
  const map = { shapes, countries: countries.map(mapFacts) };
  const now = day(), next = comingUp(commitments, now).slice(0, NEXT);
  return (
    <>
      <Story shapes={shapes} findings={findings({ countries: inOrder, topics, commitments }, now)}>
        <h1 className="max-w-[15ch] font-display text-[clamp(2.25rem,11vw,3.5rem)]/[0.99] font-semibold tracking-[-0.035em] [word-spacing:0.05em] sm:text-[min(5.5vw,11.6svh,5.75rem)] text-balance">
          {published} of {countries.length} African countries have published a national AI policy
        </h1>
        <p className="mt-6 max-w-[42ch] text-lg/relaxed text-soft lg:text-[clamp(1.05rem,2.5svh,1.25rem)]/relaxed">Read what each policy says in its own words, what it commits to and by when, and the source behind every status.</p>
        <form action="/search" className="mt-[clamp(1.25rem,3.5svh,2rem)] flex max-w-md items-end gap-4 border-b border-ink pb-1 focus-within:border-link focus-within:shadow-[0_1px_0_var(--color-link)]">
          <label className="flex-1 text-sm text-soft">Search inside the policies
            <input name="q" type="search" required autoComplete="off" placeholder="Try children or elections" className="block h-11 w-full bg-transparent text-lg text-ink outline-none placeholder:text-soft/80" />
          </label>
          <button className="h-11 cursor-pointer font-medium text-link outline-focus focus-visible:outline-3">Search</button>
        </form>
      </Story>

      <section className="border-t border-line py-20 md:py-28">
        <div className={WIDE}>
          <h2 className={HEADING}>Explore all {countries.length} countries</h2>
          <p className="mt-5 mb-10 max-w-[60ch] text-lg text-soft">
            {waiting.length > 0 && <>A second check has confirmed {countries.length - waiting.length} of {countries.length} country statuses.{waiting.length <= 3 && ` Waiting for a second source: ${listWords(waiting)}.`} </>}
            Open the source before you rely on a fact.
          </p>
          <Suspense fallback={<MapAndKey {...map} />}><ExploreMap {...map} /></Suspense>
        </div>
      </section>

      <section className="border-t border-line py-20 md:py-28">
        <div className={WIDE}>
          <h2 className={HEADING}>Published policies, year by year</h2>
          <p className="mt-5 max-w-[60ch] text-lg text-soft">Counted by the date each one was approved, launched or posted. Egypt and Mauritius had earlier strategies, which are not counted here.</p>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {publishedByYear(countries).map(({ year, countries: list }) => (
              <li key={year} className="border-t-2 border-mark pt-4">
                <h3 className="flex items-baseline justify-between font-display text-4xl font-semibold tracking-[-0.035em]">{year}<span className="font-sans text-base tracking-normal text-soft">{list.length}</span></h3>
                <ul className="mt-5 space-y-2.5 text-lg">{list.map(c => <li key={c.slug}><Link href={`/countries/${c.slug}`} className={LINK}>{c.country}</Link></li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line py-20 md:py-28">
        <div className={`${WIDE} grid gap-x-20 gap-y-16 lg:grid-cols-2`}>
          <div>
            <h2 className={`${HEADING} mb-8`}>What changed recently</h2>
            <ul>{changes.slice(0, FIRST_CHANGES).map(c => <News key={c.date + c.country + c.text} change={c} />)}</ul>
            {changes.length > FIRST_CHANGES && (
              <details className="group border-t border-line pt-5">
                <summary className={`${LINK} inline cursor-pointer list-none group-open:hidden [&::-webkit-details-marker]:hidden`}>Show all {changes.length} changes</summary>
                <ul className="-mt-5">{changes.slice(FIRST_CHANGES).map(c => <News key={c.date + c.country + c.text} change={c} />)}</ul>
              </details>
            )}
          </div>
          {next.length > 0 && (
            <div>
              <h2 className={`${HEADING} mb-8`}>What comes next</h2>
              <ul>{next.map(c => <Dated key={c.id} date={c.due} label={dueBy(c.due).replace("by", "By")}><CountryLink name={c.country} /><p className="mt-1.5">{c.commitment}</p></Dated>)}</ul>
              <p className="border-t border-line pt-5"><Link href="/commitments" className={LINK}>See all {plural(commitments.length, "commitment")}</Link></p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
