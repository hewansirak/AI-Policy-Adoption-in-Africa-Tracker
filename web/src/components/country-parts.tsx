// The parts of a country's page.
import type { ReactNode } from "react";
import { AGREEMENTS, AI_LAWS, CONVENTION, CONVENTION_LIST, FIGURES, formatDate, formatPeople, LAWS, LEVELS, type AiLaw, type Commitment, type Country, type Topics } from "@tracker/shared";
import { LINK } from "@/lib/styles";
import { Mark, OriginalWords, ResultText, Target, TopicText } from "./labels";

/** A name on the left and what is known about it on the right. */
export const Fact = ({ name, children }: { name: ReactNode; children: ReactNode }) => (
  <div className="grid gap-x-8 gap-y-1 border-t border-line py-5 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
    <dt className="text-soft">{name}</dt>
    <dd className="max-w-[70ch] wrap-anywhere">{children}</dd>
  </div>
);

const Soft = ({ children }: { children: ReactNode }) => <span className="text-soft">{children}</span>;

export function Commitments({ country, commitments, day }: { country: Country; commitments: Commitment[]; day: string }) {
  return (
    <ul>
      {commitments.map(c => (
        <li key={c.id} className="grid gap-x-10 gap-y-3 border-t border-line py-6 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div>
            <h3 className="text-lg/snug font-semibold">{c.commitment}</h3>
            <p className="mt-1.5 text-soft"><Target commitment={c} url={country.policy_text_url} /></p>
            <OriginalWords quote={c.quote} language={country.text?.language} />
          </div>
          <div><ResultText commitment={c} day={day} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Coverage({ country, topics }: { country: Country; topics: Topics }) {
  const policy = topics.policies[country.country];
  if (!policy) return null;
  return (
    <>
      {policy.note && <p className="mb-6 max-w-[70ch] text-soft">{policy.note}</p>}
      <dl>
        {topics.topics.map(t => {
          const entry = policy.entries[t.id];
          if (!entry) return null;
          const { mark, name } = LEVELS[entry.level];
          return (
            <Fact key={t.id} name={<span className="flex items-baseline gap-2.5 font-semibold text-ink"><Mark kind={mark} className="translate-y-0.5 text-mark" />{t.name}</span>}>
              {entry.level === "none" ? <Soft>{name}</Soft> : <TopicText entry={entry} url={country.policy_text_url} language={country.text?.language} />}
            </Fact>
          );
        })}
      </dl>
    </>
  );
}

const AiLawList = ({ laws }: { laws: AiLaw[] }) => laws.map(l => (
  <div key={l.name} className="not-first:mt-6">
    <p className="font-semibold">{l.name}</p>
    <p className="text-soft">{AI_LAWS[l.stage].name}, {formatDate(l.date)}</p>
    <p className="mt-1.5">{l.text} {l.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url} className={LINK}>{s.title}</a></span>)}</p>
  </div>
));

export function Rules({ country: c }: { country: Country }) {
  const name = c.data_law_name || LAWS[c.data_law];
  return (
    <dl>
      <Fact name="AI bills and laws">{c.ai_laws.length ? <AiLawList laws={c.ai_laws} /> : AI_LAWS.none.name}</Fact>
      <Fact name="Data protection law">
        {c.data_law_name && c.data_law_url ? <a href={c.data_law_url} className={LINK}>{name}</a> : name}
        {c.data_law_authority && <><br /><Soft>{c.data_law_authority}</Soft></>}
      </Fact>
      <Fact name="African Union data convention">
        {CONVENTION[c.malabo]}{c.malabo_date && <> <Soft>({formatDate(c.malabo_date)})</Soft></>}<br /><Soft>African Union list of {formatDate(CONVENTION_LIST)}</Soft>
      </Fact>
      {AGREEMENTS.map(a => <Fact key={a.id} name={a.name}>{c[a.id] ? a.yes : a.no}</Fact>)}
    </dl>
  );
}

export function Figures({ country: c }: { country: Country }) {
  const figures = [
    { name: "Population", value: c.population === null ? "" : formatPeople(c.population), year: c.population_year },
    { name: "Internet use", value: c.internet === null ? "" : `${Math.round(c.internet)}% of people`, year: c.internet_year },
    ...FIGURES.map(f => {
      const value = c[f.id];
      return { name: f.name, value: value === null ? "" : f.say(value), year: c[`${f.id}_year`] };
    }),
  ];
  if (!figures.some(f => f.value)) return <p>The World Bank, the source used for these figures, has none for this country.</p>;
  return (
    <>
      <dl className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
        {figures.map(f => (
          <div key={f.name} className="border-t border-line py-5">
            <dt className="text-soft">{f.name}</dt>
            <dd className="mt-1 text-xl/snug font-semibold">{f.value || <span className="text-base font-normal">No figure</span>}{f.value && <span className="text-base font-normal text-soft"> ({f.year})</span>}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[15px] text-soft">World Bank, latest year for each figure. <a href="/method#figures" className={LINK}>Sources and notes</a></p>
    </>
  );
}
