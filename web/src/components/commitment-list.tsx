"use client";

import { dueBy, lastDay, pageLink, plural, RESULTS, resultOf, slugify, type Commitment, type Result } from "@tracker/shared";
import { useAddress } from "@/lib/address";
import { BUTTON, FIELD, LINK, SUBHEADING } from "@/lib/styles";
import { CountryLink, Mark, OriginalWords, ResultText } from "./labels";

const WORDS = ["country", "result"] as const;

export interface ListedCommitment extends Commitment {
  topicName: string;
  url: string;
  language?: string;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** The commitments by year, with a menu for one country or one result: "/commitments?country=zimbabwe&result=done". */
export function CommitmentList({ commitments, day }: { commitments: ListedCommitment[]; day: string }) {
  const [words, change] = useAddress(WORDS);
  const sorted = [...commitments].sort((a, b) => lastDay(a.due).localeCompare(lastDay(b.due)) || a.country.localeCompare(b.country, "en"));
  const shown = sorted.filter(c => (!words.country || slugify(c.country) === words.country) && (!words.result || resultOf(c, day) === words.result));
  const names = [...new Set(commitments.map(c => c.country))].sort((a, b) => a.localeCompare(b, "en"));
  const results = (Object.keys(RESULTS) as (Result | "unchecked")[]).filter(id => commitments.some(c => resultOf(c, day) === id));

  const inYear = (year: string) => shown.filter(c => c.due.startsWith(year));
  const thisYear = day.slice(0, 4), all = commitments.map(c => Number(c.due.slice(0, 4)));
  const first = Math.min(...all), last = Math.max(...all);
  // This year and later come first. Earlier years follow, newest first.
  const listed = [...new Set(shown.map(c => c.due.slice(0, 4)))];
  const inOrder = [...listed.filter(y => y >= thisYear), ...listed.filter(y => y < thisYear).reverse()];

  return (
    <>
      <ol aria-label="Commitments by target year" className="flex border-b border-ink">
        {Array.from({ length: last - first + 1 }, (_, i) => String(first + i)).map(year => {
          const list = inYear(year);
          const column = (
            <>
              <span className="flex w-[2.4rem] flex-wrap-reverse gap-1 max-sm:w-4">{list.map(c => <Mark key={c.id} kind={RESULTS[resultOf(c, day)].mark} />)}</span>
              <span className={`text-sm tabular-nums max-sm:text-xs ${year === thisYear ? "rounded bg-ink px-1.5 font-semibold text-page max-sm:px-0.5" : ""}`}><span className="max-sm:hidden">{year.slice(0, 2)}</span><span className="sm:hidden">’</span>{year.slice(2)}</span>
            </>
          );
          const look = "flex h-full flex-col items-center justify-end gap-2.5 rounded-t-lg pt-3 pb-2";
          return (
            <li key={year} className="min-w-0 flex-1">
              {list.length ? <a href={`#due-${year}`} aria-label={`${year}: ${plural(list.length, "commitment")}`} className={`${look} outline-focus transition-colors hover:bg-hover focus-visible:outline-3`}>{column}</a> : <div className={`${look} text-soft`}>{column}</div>}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-soft">
        {results.map(id => <span key={id} className="inline-flex items-center gap-2"><Mark kind={RESULTS[id].mark} />{RESULTS[id].name}</span>)}
      </p>

      <div className="mt-14 grid max-w-3xl gap-4 sm:grid-cols-2">
        <label className="block text-sm text-soft">Country
          <select id="commitment-country" value={words.country} onChange={e => change({ country: e.target.value })} className={FIELD}>
            <option value="">All countries</option>
            {names.map(name => <option key={name} value={slugify(name)}>{name} ({commitments.filter(c => c.country === name).length})</option>)}
          </select>
        </label>
        <label className="block text-sm text-soft">Result
          <select id="commitment-result" value={words.result} onChange={e => change({ result: e.target.value })} className={FIELD}>
            <option value="">All results</option>
            {results.map(id => <option key={id} value={id}>{RESULTS[id].name}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <a className={BUTTON} download href="/api/downloads/commitments.csv">Download CSV</a>
        <p role="status" className="font-medium">{shown.length === commitments.length ? `All ${commitments.length} commitments` : `${shown.length} of ${commitments.length} commitments`}</p>
      </div>

      {!shown.length && <p className="mt-10 border-t border-line py-8 text-lg">No commitment matches. Choose another country or result.</p>}
      {inOrder.map(year => (
        <section key={year} id={`due-${year}`} className="mt-16 scroll-mt-24">
          <h2 className={`mb-5 ${SUBHEADING}`}>Planned for {year}</h2>
          <ul>
            {inYear(year).map(c => (
              <li key={c.id} className="grid gap-x-10 gap-y-3 border-t border-line py-6 lg:grid-cols-[11rem_minmax(0,6fr)_minmax(0,5fr)]">
                <div className="max-lg:flex max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-4"><CountryLink name={c.country} /><p className="mt-1.5 text-[15px] text-soft">{c.topicName}</p></div>
                <div>
                  <h3 className="text-lg/snug font-semibold">{c.commitment}</h3>
                  <p className="mt-1.5">Target: {dueBy(c.due)}. <span className="text-soft">In the policy: {lowerFirst(c.due_text)}, <a href={pageLink(c.url, c.page)} className={LINK}>page {c.page}</a>.</span></p>
                  <OriginalWords quote={c.quote} language={c.language} />
                </div>
                <div><ResultText commitment={c} day={day} /></div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
