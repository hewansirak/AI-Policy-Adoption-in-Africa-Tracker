"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { documentTitle, filterCountries, formatDate, isUnverified, LAYERS, matchingTopics, searchable, SORTS, type ListFacts, type TopicWords } from "@tracker/shared";
import { useAddress } from "@/lib/address";
import { BUTTON, FIELD, LINK } from "@/lib/styles";
import { CountryLink, Status } from "./labels";

const WORDS = ["query", "group", "region", "year", "sort", "disagree"] as const;
const FIRST_ROWS = 20;
const LABEL = "text-sm text-soft lg:hidden";
const WARNING = "block text-[15px] font-medium text-alert";

/** Says why a country matched when the words are not in its name or title. */
function FoundUnder({ country: c, query, topics }: { country: ListFacts; query: string; topics: TopicWords }) {
  const words = searchable(query).trim();
  if (!words || searchable(`${c.country} ${c.title}`).includes(words)) return null;
  const found = matchingTopics(c.country, query, topics);
  return found.length > 0 && <span className="block text-[15px] text-soft">Found under: {found.map(t => t.name).join(", ")}</span>;
}

/** The searchable list. Its filters are kept in the address: "/countries?group=status:Published&region=East". */
export function CountryList({ countries, topics }: { countries: ListFacts[]; topics: TopicWords }) {
  const [words, change] = useAddress(WORDS);
  const [all, setAll] = useState(false);
  const router = useRouter();
  const shown = filterCountries(countries, { ...words, disagree: words.disagree === "true" }, topics);
  const rows = all ? shown : shown.slice(0, FIRST_ROWS);
  const regions = [...new Set(countries.map(c => c.subregion))].sort();
  const years = [...new Set(countries.map(c => c.key_date.slice(0, 4)).filter(Boolean))].sort().reverse();
  const filters = new URLSearchParams(Object.entries(words).filter(([, value]) => value)).toString();

  return (
    <>
      <form role="search" className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1.6fr_1fr_1fr_1.2fr]" onSubmit={event => {
        event.preventDefault();
        if (words.query && shown[0]) router.push(`/countries/${shown[0].slug}`);
      }}>
        <label className="block text-sm text-soft max-lg:col-span-2">Search
          <input id="query" type="search" autoComplete="off" placeholder="Try Kenya, Swahili or drones" value={words.query} onChange={e => change({ query: e.target.value })} className={FIELD} />
        </label>
        <label className="block text-sm text-soft">Show
          <select id="group" value={words.group} onChange={e => change({ group: e.target.value })} className={FIELD}>
            <option value="">All countries</option>
            {LAYERS.map(layer => (
              <optgroup key={layer.id} label={layer.name}>{layer.groups.map(g => <option key={g.name} value={`${layer.id}:${g.name}`}>{g.name}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <label className="block text-sm text-soft">Region
          <select id="region" value={words.region} onChange={e => change({ region: e.target.value })} className={FIELD}>
            <option value="">All regions</option>
            {regions.map(region => <option key={region}>{region}</option>)}
          </select>
        </label>
        <label className="block text-sm text-soft">Latest date
          <select id="year" value={words.year} onChange={e => change({ year: e.target.value })} className={FIELD}>
            <option value="">Any year</option>
            {years.map(year => <option key={year}>{year}</option>)}
          </select>
        </label>
        <label className="block text-sm text-soft">Sort by
          <select id="sort" value={words.sort || "progress"} onChange={e => change({ sort: e.target.value === "progress" ? "" : e.target.value })} className={FIELD}>
            {Object.entries(SORTS).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      </form>

      <div className="mt-5 mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input id="disagree" type="checkbox" checked={words.disagree === "true"} onChange={e => change({ disagree: e.target.checked ? "true" : "" })} className="size-5 accent-link outline-focus focus-visible:outline-3" />
          Only where sources disagree
        </label>
        <button type="button" className={BUTTON} onClick={() => change({ query: "", group: "", region: "", year: "", sort: "", disagree: "" })}>Clear filters</button>
        <a className={BUTTON} download href={`/api/downloads/countries.csv${filters && `?${filters}`}`}>Download CSV</a>
        <p role="status" id="count" className="font-medium">{shown.length === countries.length ? `All ${countries.length} countries` : `${shown.length} of ${countries.length} countries`}</p>
      </div>

      {shown.length > 0 ? (
        <table className="w-full max-lg:block">
          <thead className="max-lg:hidden">
            <tr className="border-b border-ink text-left text-sm text-soft">
              {["Country", "Status", "Document", "Latest date", "How it was checked"].map(name => <th key={name} className="pr-6 pb-3 font-normal">{name}</th>)}
            </tr>
          </thead>
          <tbody id="rows" className="max-lg:block">
            {rows.map(c => (
              <tr key={c.slug} className="border-b border-line align-top transition-colors hover:bg-tint max-lg:block max-lg:py-5 lg:[&>*]:py-4 lg:[&>*]:pr-6">
                <th scope="row" className="text-left text-lg font-normal max-lg:mb-2 max-lg:block max-lg:text-xl lg:w-[17%]"><CountryLink name={c.country} /></th>
                <td className="max-lg:block lg:w-[21%]"><Status name={c.status} /></td>
                <td className="wrap-anywhere max-lg:mt-1 max-lg:block">{documentTitle(c)}<FoundUnder country={c} query={words.query} topics={topics} /></td>
                <td className="max-lg:mt-1 max-lg:block lg:w-[13%]">{c.key_date && <><span className={LABEL}>Latest date: </span>{formatDate(c.key_date)}</>}</td>
                <td className="max-lg:mt-1 max-lg:block lg:w-[19%]">
                  <span className={LABEL}>Checked: </span>{isUnverified(c) ? <span className={WARNING}>Not yet verified</span> : c.check_level}
                  {c.trackers_disagree === "Yes" && <span className={WARNING}>Sources disagree</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="border-t border-line py-8 text-lg">No country matches. Clear the filters to see all of them.</p>}
      {rows.length < shown.length && <p className="mt-8"><button type="button" id="more" className={LINK} onClick={() => setAll(true)}>Show all {shown.length} countries</button></p>}
    </>
  );
}
