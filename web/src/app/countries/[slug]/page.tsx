import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CHECKS, citation, documentTitle, formatDate, isUnverified, KINDS, SITE_URL } from "@tracker/shared";
import { CloseUp } from "@/components/close-up";
import { CopyButton } from "@/components/copy-button";
import { Commitments, Coverage, Fact, Figures, Rules } from "@/components/country-parts";
import { Linked, Status } from "@/components/labels";
import { commitments, countries, day, shapes, topics } from "@/lib/data";
import { BUTTON, LINK, MAIN_BUTTON, SUBHEADING, TITLE, WIDE } from "@/lib/styles";

export const revalidate = 86_400;
export const dynamicParams = false;
export const generateStaticParams = () => countries.map(({ slug }) => ({ slug }));

type Props = PageProps<"/countries/[slug]">;

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return countries.find(c => c.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  return { title: c.country, description: `National AI policy in ${c.country}. Status: ${c.status}. ${c.title ? `Document: ${documentTitle(c)}. ` : ""}Sources, commitments, laws and figures.` };
}

export default async function CountryPage({ params }: Props) {
  const c = await find(params);
  const own = commitments.filter(x => x.country === c.country);
  const kind = c.text && KINDS[c.text.kind];
  const checked = kind?.checked ?? CHECKS.find(x => x.name === c.check_level)?.meaning;
  const parts: { id: string; name: string; body: ReactNode }[] = [
    { id: "status", name: "Status and sources", body: (
      <dl>
        <Fact name="What happened"><Linked>{c.event}</Linked></Fact>
        {c.key_date && <Fact name="Latest key date">{formatDate(c.key_date)}</Fact>}
        <Fact name="How it was checked">
          {isUnverified(c) && "Not yet verified. "}{checked} Last checked {formatDate(c.last_checked)}.{" "}
          {c.second_check ? `Confirmed in a second check on ${formatDate(c.second_check)}.` : "The second check is still to come."}
        </Fact>
        {c.notes && <Fact name={c.trackers_disagree === "Yes" ? "Where sources disagree" : "Good to know"}><Linked>{c.notes}</Linked></Fact>}
      </dl>
    ) },
    ...(own.length ? [{ id: "commitments", name: "Commitments", body: <Commitments country={c} commitments={own} day={day()} /> }] : []),
    ...(topics.policies[c.country] ? [{ id: "topics", name: "What the policy says", body: <Coverage country={c} topics={topics} /> }] : []),
    { id: "laws", name: "Laws and agreements", body: <Rules country={c} /> },
    { id: "figures", name: "Country figures", body: <Figures country={c} /> },
  ];

  return (
    <>
      <header className={`${WIDE} grid items-center gap-x-12 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`}>
        <div className="pt-8 pb-10 md:py-14">
          <Link href="/countries" className={LINK}>All countries</Link>
          <h1 className={`mt-6 wrap-break-word ${TITLE}`}>{c.country}</h1>
          <p className="mt-5 text-xl"><Status name={c.status} /></p>
          {c.title && <p className="mt-2 max-w-[46ch] text-lg/relaxed text-soft">{documentTitle(c)}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {c.policy_text_url && <a href={c.policy_text_url} className={MAIN_BUTTON}>{kind?.read ?? "Read the text"}</a>}
            {c.text && <Link href={`/search?country=${c.slug}`} className={BUTTON}>Search inside it</Link>}
            {c.source_url && c.source_url !== c.policy_text_url && <a href={c.source_url} className={BUTTON}>Open the source</a>}
          </div>
        </div>
        <div className="max-md:hidden"><CloseUp shapes={shapes} name={c.country} /></div>
      </header>

      <div className={`${WIDE} pb-24 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-16`}>
        <nav aria-label="On this page" className="lg:border-t lg:border-ink lg:pt-6">
          <ul className="flex gap-x-6 gap-y-1 max-lg:overflow-x-auto max-lg:pb-2 max-lg:whitespace-nowrap lg:sticky lg:top-26 lg:flex-col">
            {parts.map(p => <li key={p.id}><a href={`#${p.id}`} className="inline-block py-1.5 text-soft underline-offset-4 outline-focus hover:text-ink hover:underline focus-visible:outline-3 max-lg:text-link max-lg:underline">{p.name}</a></li>)}
          </ul>
        </nav>
        <div>
          {parts.map(p => (
            <section key={p.id} id={p.id} className="scroll-mt-20 border-t border-ink pt-6 not-first:mt-16 max-lg:first:mt-6">
              <h2 className={`mb-6 ${SUBHEADING}`}>{p.name}</h2>
              {p.body}
            </section>
          ))}
          <div className="mt-12 flex flex-wrap gap-3">
            <CopyButton text={citation(c, SITE_URL)} done="Citation copied">Copy citation</CopyButton>
            <Link href={`/compare/${c.slug}`} className={BUTTON}>Compare with others</Link>
          </div>
        </div>
      </div>
    </>
  );
}
