"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { LEVELS, type Level } from "@tracker/shared";
import { Mark } from "./labels";

export interface GridRow {
  id: string;
  name: string;
  /** How many policies set out action. */
  plans: number;
  cells: { country: string; slug: string; level: Level }[];
}

/** Every topic and every policy as squares. A name opens the topic, and a square opens it at that policy. */
export function TopicGrid({ rows }: { rows: GridRow[] }) {
  const { id: chosen = rows[0]?.id } = useParams<{ id?: string }>();
  return (
    <div>
      <div aria-hidden="true" className="flex h-28 items-end pr-9 pb-2 pl-44 text-[13px] max-sm:hidden">
        {rows[0]?.cells.map(c => <span key={c.slug} className="flex flex-1 justify-center"><span className="rotate-180 whitespace-nowrap [writing-mode:vertical-rl]">{c.country}</span></span>)}
      </div>
      <ul>
        {rows.map(row => {
          const here = row.id === chosen;
          return (
            <li key={row.id} className={`flex rounded-lg transition-colors max-sm:flex-wrap max-sm:px-2 max-sm:pb-2 ${here ? "bg-sea text-white" : "hover:bg-hover"}`}>
              <Link href={`/topics/${row.id}`} aria-current={here ? "page" : undefined} className="flex min-h-10 w-44 shrink-0 items-center rounded-lg px-3 text-[15px]/tight outline-focus focus-visible:outline-3 max-sm:w-[85%] max-sm:px-0 max-sm:text-base aria-[current=page]:font-semibold">{row.name}</Link>
              <span className="flex flex-1 max-sm:order-1 max-sm:basis-full">
                {row.cells.map(c => {
                  const { name, mark } = LEVELS[c.level];
                  return (
                    <Link key={c.slug} href={`/topics/${row.id}#${c.slug}`} prefetch={false} title={`${c.country}: ${name.toLowerCase()}`} aria-label={`${row.name}, ${c.country}: ${name.toLowerCase()}`}
                      className="group grid min-h-7 flex-1 place-items-center rounded outline-focus focus-visible:outline-3">
                      <Mark kind={mark} className={`transition-transform group-hover:scale-135 ${here ? "text-white" : "text-mark"}`} />
                    </Link>
                  );
                })}
              </span>
              <span title="Policies that set out action" className="grid w-9 shrink-0 place-items-center font-semibold tabular-nums max-sm:ml-auto max-sm:w-auto">{row.plans}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-soft">
        {Object.values(LEVELS).map(l => <span key={l.name} className="inline-flex items-center gap-2"><Mark kind={l.mark} />{l.name}</span>)}
      </p>
    </div>
  );
}
