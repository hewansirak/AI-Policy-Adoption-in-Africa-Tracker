// Small signs and pieces of text that many pages share.
import Link from "next/link";
import { dueBy, languageCode, linkParts, pageLink, pageParts, RESULTS, resultOf, slugify, STATUSES, statusRank, type Commitment, type MarkKind, type StatusName, type TextPart, type TopicEntry } from "@tracker/shared";
import { BACKGROUND } from "@/lib/palette";
import { LINK } from "@/lib/styles";

export const CountryLink = ({ name, className = LINK }: { name: string; className?: string }) => <Link href={`/countries/${slugify(name)}`} prefetch={false} className={className}>{name}</Link>;

export function Status({ name }: { name: StatusName }) {
  return (
    <span className="inline-flex items-baseline gap-2.5">
      <i className={`size-3.5 shrink-0 translate-y-0.5 rounded-[4px] ring-1 ring-soft/40 ${BACKGROUND[STATUSES[statusRank(name)]?.colour ?? "s0"]}`} />
      {name}
    </span>
  );
}

const MARKS: Record<MarkKind, string> = {
  full: "border-2 bg-current",
  half: "border-2 bg-[linear-gradient(135deg,currentColor_50%,transparent_50%)]",
  empty: "border-[1.5px] opacity-75",
  later: "border-0 bg-[radial-gradient(currentColor_0_2.8px,transparent_3.4px)]",
};

/** A small square: full, half or empty. "later" is a dot, for things that are still ahead. */
export const Mark = ({ kind, className = "text-mark" }: { kind: MarkKind; className?: string }) =>
  <i className={`inline-block size-3.5 shrink-0 rounded-[4px] border-current ${MARKS[kind]} ${className}`} />;

const Parts = ({ parts }: { parts: TextPart[] }) => parts.map((part, i) => (part.href ? <a key={i} href={part.href} className={LINK}>{part.text}</a> : part.text));

/** Text from the data. Any address in it becomes a link that shows the name of its site. */
export const Linked = ({ children }: { children: string }) => <Parts parts={linkParts(children)} />;

/** The policy's own words, shown when asked for. A quote made of several parts has "…" between them. */
export function OriginalWords({ quote, language }: { quote?: string[]; language?: string }) {
  if (!quote?.length) return null;
  const words = quote.join(" … ");
  return (
    <details className="group mt-1.5">
      <summary className="inline-block cursor-pointer list-none py-1 text-[15px] font-medium text-link outline-focus focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
        <span className="border-b border-current group-open:hidden">Show the original words</span><span className="hidden border-b border-current group-open:inline">Hide the original words</span>
      </summary>
      <blockquote lang={languageCode(words, language)} dir="auto" className="mt-2 max-w-[70ch] rounded-lg bg-tint px-5 py-4 wrap-anywhere hyphens-auto">{words}</blockquote>
    </details>
  );
}

/** What a policy says on a topic: the summary with its page links, and the policy's own words. */
export function TopicText({ entry, url, language }: { entry: TopicEntry; url: string; language?: string }) {
  const { text = "", page, reported, quote } = entry;
  return (
    <>
      <p className="max-w-[70ch]">
        <Parts parts={pageParts(text, url)} />
        {page && <> <a href={pageLink(url, page)} className={LINK}>Page&nbsp;{page}</a></>}
        {reported && <> {reported.text} <a href={reported.url} className={LINK}>News source</a></>}
      </p>
      <OriginalWords quote={quote} language={language} />
    </>
  );
}

/** What was found about a commitment, with links to the evidence. */
export function ResultText({ commitment: c, day }: { commitment: Commitment; day: string }) {
  const { name, mark } = RESULTS[resultOf(c, day)];
  return (
    <>
      <p className="flex items-baseline gap-2.5 font-medium"><Mark kind={mark} className="translate-y-0.5 text-mark" />{name}</p>
      {c.found && <p className="mt-1">{c.found}</p>}
      {c.evidence && c.evidence.length > 0 && (
        <p className="mt-1 text-[15px]">{c.evidence.map((e, i) => <span key={e.url}>{i > 0 && ", "}<a href={e.url} className={LINK}>{e.title}</a></span>)}</p>
      )}
    </>
  );
}

export const Target = ({ commitment: c, url }: { commitment: Commitment; url: string }) => (
  <>Target: {dueBy(c.due)}, <a href={pageLink(url, c.page)} className={LINK}>page {c.page}</a></>
);
