"use client";

import { useEffect, useState } from "react";
import { EXAMPLES, languageCode, listWords, pageLink, plural, slugify, type FoundPage, type TextKind } from "@tracker/shared";
import { useAddress } from "@/lib/address";
import { BUTTON, FIELD, LINK, MAIN_BUTTON } from "@/lib/styles";
import { CountryLink } from "./labels";

const WORDS = ["q", "country"] as const;
const FIRST_PAGES = 3, WAIT = 300, LONGEST = 200;

interface Result {
  country: string;
  slug: string;
  language: string;
  kind: TextKind;
  policy_text_url: string;
  found: FoundPage[];
}

/** What /api/search sends back. */
interface Answer {
  also: string[];
  pages: number;
  results: Result[];
  missing: string[];
}

/** Asks the API after a short pause in the typing. Only the answer to the latest question counts. */
function useAnswer(question: string) {
  const [reply, setReply] = useState<{ question: string; answer?: Answer }>();
  useEffect(() => {
    if (!question) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?${question}`, { signal: stop.signal });
        if (!response.ok) throw new Error(`The search answered ${response.status}`);
        setReply({ question, answer: await response.json() as Answer });
      } catch {
        if (!stop.signal.aborted) setReply({ question });
      }
    }, WAIT);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [question]);
  return reply;
}

function Page({ url, language, found: { page, pieces, before, after } }: { url: string; language: string; found: FoundPage }) {
  const words = pieces.map(p => p.text).join("");
  return (
    <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
      {/* A Word file has no fixed pages, so its page numbers can differ a little on another computer. */}
      <span><a href={pageLink(url, page)} className={LINK}>{/\.docx?$/i.test(url) ? "About page" : "Page"} {page}</a></span>
      <p lang={languageCode(words, language)} dir="auto" className="max-w-[75ch] wrap-anywhere">
        {before && "… "}{pieces.map((p, i) => (p.hit ? <mark key={i} className="rounded-[3px] bg-found px-0.5 text-ink">{p.text}</mark> : p.text))}{after && " …"}
      </p>
    </li>
  );
}

function Document({ result: r }: { result: Result }) {
  const [all, setAll] = useState(false);
  return (
    <li className="grid gap-x-10 gap-y-4 border-t border-line py-7 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <div><span className="text-lg"><CountryLink name={r.country} /></span><p className="mt-1.5 text-[15px] text-soft">{plural(r.found.length, "page")}, {r.kind.toLowerCase()} in {r.language}</p></div>
      <div>
        <ol className="space-y-5">{(all ? r.found : r.found.slice(0, FIRST_PAGES)).map(f => <Page key={f.page} url={r.policy_text_url} language={r.language} found={f} />)}</ol>
        {!all && r.found.length > FIRST_PAGES && <button type="button" className={`mt-6 ${BUTTON}`} onClick={() => setAll(true)}>Show {plural(r.found.length - FIRST_PAGES, "more page")}</button>}
      </div>
    </li>
  );
}

/** Search inside the policy texts. The words are kept in the address: "/search?q=women&country=kenya". */
export function TextSearch({ countries }: { countries: string[] }) {
  const [{ q, country }, change] = useAddress(WORDS);
  const words = q.trim();
  const question = words ? new URLSearchParams({ q: words, ...(country && { country }) }).toString() : "";
  const reply = useAnswer(question);
  const waiting = Boolean(question) && reply?.question !== question;
  const answer = question ? reply?.answer : undefined;

  const status = !question ? "" : waiting ? "Searching the documents…"
    : !answer ? "The documents could not be searched. Change a word to try again."
    : answer.results.length ? `Found on ${plural(answer.pages, "page")} in ${plural(answer.results.length, "document")}.`
    : "Nothing was found. Try fewer words, or one of the examples.";

  return (
    <>
      <form role="search" onSubmit={event => event.preventDefault()} className="grid max-w-4xl items-end gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
        <label className="block text-sm text-soft">Words to find
          <input id="text-query" type="search" autoComplete="off" maxLength={LONGEST} placeholder="Try facial recognition" value={q} onChange={e => change({ q: e.target.value })} className={FIELD} />
        </label>
        <label className="block text-sm text-soft">Policy
          <select id="text-country" value={country} onChange={e => change({ country: e.target.value })} className={FIELD}>
            <option value="">All documents</option>
            {countries.map(name => <option key={name} value={slugify(name)}>{name}</option>)}
          </select>
        </label>
        <button className={MAIN_BUTTON}>Search</button>
      </form>
      <div role="group" aria-label="Examples" className="mt-5 flex flex-wrap gap-2">
        {EXAMPLES.map(example => <button key={example} type="button" onClick={() => change({ q: example })} className="min-h-10 cursor-pointer rounded-lg bg-hover px-4 text-[15px] outline-focus transition-colors hover:bg-ink hover:text-page focus-visible:outline-3">{example}</button>)}
      </div>

      <div className="mt-14">
        <p role="status" className="text-xl font-semibold">{status}</p>
        {answer && (
          <div className={`transition-opacity ${waiting ? "opacity-40" : ""}`}>
            <p className="mt-2 max-w-[80ch] text-[15px] text-soft">
              {answer.also.length > 0 && <>Also searched: {answer.also.map((word, i) => <span key={word}>{i > 0 && ", "}<bdi>{word}</bdi></span>)}. </>}
              {answer.results.length > 0 && answer.missing.length > 0 && `Not found in ${listWords(answer.missing)}.`}
            </p>
            <ul className="mt-8">{answer.results.map(r => <Document key={`${reply?.question} ${r.slug}`} result={r} />)}</ul>
          </div>
        )}
      </div>
    </>
  );
}
