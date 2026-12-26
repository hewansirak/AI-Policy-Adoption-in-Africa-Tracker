import type { Metadata } from "next";
import { listWords, resultOf } from "@tracker/shared";
import { CommitmentList } from "@/components/commitment-list";
import { PageHead } from "@/components/page-head";
import { commitments, countries, day, topics } from "@/lib/data";
import { WIDE } from "@/lib/styles";

export const revalidate = 86_400;
export const metadata: Metadata = { title: "Commitments", description: "What African AI policies commit to by a certain date, and what public sources show about each one." };

export default function Commitments() {
  const now = day();
  const names = [...new Set(commitments.map(c => c.country))];
  const others = Object.keys(topics.policies).filter(n => !names.includes(n)).sort((a, b) => a.localeCompare(b, "en"));
  const ahead = commitments.filter(c => resultOf(c, now) === "notdue").length;
  const found = commitments.filter(c => ["done", "partly"].includes(resultOf(c, now))).length;
  const listed = commitments.map(c => {
    const country = countries.find(x => x.country === c.country);
    return { ...c, topicName: topics.topics.find(t => t.id === c.topic)?.name ?? "", url: country?.policy_text_url ?? "", language: country?.text?.language };
  });
  return (
    <>
      <PageHead title={`${commitments.length} commitments with a target date, from ${names.length} policies`}
        lead={`${ahead} are still ahead. For ${found} of the ${commitments.length - ahead} whose date has passed, public sources show progress. An empty square only means that nothing public was found.`} />
      <div className={`${WIDE} pb-24`}>
        <CommitmentList commitments={listed} day={now} />
        <p className="mt-16 max-w-[70ch] border-t border-ink pt-6 text-soft">This is a selection. It lists commitments with both a result that can be checked and a date. None were found in the texts from {listWords(others)}.</p>
      </div>
    </>
  );
}
