import { LEVELS, slugify, type Level, type Topic } from "@tracker/shared";
import { countries, topics } from "@/lib/data";
import { SUBHEADING } from "@/lib/styles";
import { CountryLink, Mark, TopicText } from "./labels";

const ORDER = Object.keys(LEVELS) as Level[];

/** What every policy says on one topic. The ones that set out action come first. */
export function TopicAnswers({ topic }: { topic: Topic }) {
  const answers = Object.entries(topics.policies).flatMap(([name, { note, entries }]) => {
    const entry = entries[topic.id], country = countries.find(c => c.country === name);
    return entry && country ? [{ name, note, entry, country }] : [];
  }).sort((a, b) => ORDER.indexOf(a.entry.level) - ORDER.indexOf(b.entry.level) || a.name.localeCompare(b.name, "en"));
  return (
    <article className="scroll-mt-24">
      <h2 className={SUBHEADING}>{topic.question}</h2>
      <p className="mt-3 mb-6 text-soft">{answers.filter(a => a.entry.level === "plan").length} of {answers.length} policies set out action.</p>
      <ul>
        {answers.map(({ name, note, entry, country }) => (
          <li key={name} id={slugify(name)} className="scroll-mt-28 border-t border-line py-5 transition-colors target:-mx-4 target:rounded-lg target:bg-hover target:px-4">
            <p className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-lg"><CountryLink name={name} /></span>
              <span className="inline-flex items-center gap-2 text-[15px] text-soft"><Mark kind={LEVELS[entry.level].mark} />{LEVELS[entry.level].name}</span>
            </p>
            {entry.level === "none" ? note && <p>{note}</p> : <TopicText entry={entry} url={country.policy_text_url} language={country.text?.language} />}
          </li>
        ))}
      </ul>
    </article>
  );
}
