import type { ReactNode } from "react";
import { slugify } from "@tracker/shared";
import { PageHead } from "@/components/page-head";
import { TopicGrid } from "@/components/topic-grid";
import { topics } from "@/lib/data";
import { WIDE } from "@/lib/styles";

export default function TopicsLayout({ children }: { children: ReactNode }) {
  const names = Object.keys(topics.policies).sort((a, b) => a.localeCompare(b, "en"));
  const rows = topics.topics.map(({ id, name }) => {
    const cells = names.map(country => ({ country, slug: slugify(country), level: topics.policies[country]?.entries[id]?.level ?? "none" as const }));
    return { id, name, cells, plans: cells.filter(c => c.level === "plan").length };
  });
  return (
    <>
      <PageHead title={`What ${names.length} policies say, topic by topic`} lead="Choose a topic, or a square to go straight to one policy. Summaries were drafted with AI from the full documents, and the original words sit under each one." />
      <div className={`${WIDE} grid items-start gap-x-16 gap-y-12 pb-24 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]`}>
        <div className="lg:[@media(min-height:800px)]:sticky lg:[@media(min-height:800px)]:top-20"><TopicGrid rows={rows} /></div>
        {children}
      </div>
    </>
  );
}
