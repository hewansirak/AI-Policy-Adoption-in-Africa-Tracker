"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Finding, Shape } from "@tracker/shared";
import { BACKGROUND } from "@/lib/palette";
import { Relief } from "./relief";

const TURNS = [-0.1, 0.12, -0.14, 0.08, -0.06, 0.14, -0.1];

interface Props {
  shapes: Shape[];
  findings: Finding[];
  /** What the page opens with. */
  children: ReactNode;
}

/** The opening and the key findings. The map stays in view and changes with the finding that is being read. */
export function Story({ shapes, findings, children }: Props) {
  const [active, setActive] = useState(0);
  const text = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
    }, { rootMargin: "-55% 0px -44% 0px" });
    for (const item of text.current?.children ?? []) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  const finding = findings[active] ?? findings[0];
  if (!finding) return null;
  return (
    <section className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]">
      <div className="flex flex-col justify-center px-5 pt-8 pb-6 md:px-10 lg:min-h-[calc(100svh-4.5rem)] lg:py-10 lg:pr-0">{children}</div>
      <div className="z-10 bg-page max-lg:sticky max-lg:top-18 max-lg:border-b max-lg:border-line lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="flex h-[48svh] flex-col lg:sticky lg:top-18 lg:h-[calc(100svh-4.5rem)]">
          <div className="min-h-0 flex-1"><Relief shapes={shapes} places={finding.places} turn={TURNS[active] ?? 0} /></div>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 px-5 pb-4 text-[13px]/snug text-soft lg:pb-8 lg:text-sm" aria-label="What the colours mean">
            {finding.keys.map(key => (
              <li key={key.name} className="flex items-center gap-2">
                <i className={`size-3 rounded-[3px] ring-1 ring-soft/40 ${BACKGROUND[key.colour]}`} />
                {key.name} <b className="font-semibold text-ink tabular-nums">{key.count}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ol ref={text} className="px-5 md:px-10 lg:pr-0 lg:pb-[12svh]">
        {findings.map((f, i) => (
          <li key={f.id} data-index={i} className="flex min-h-[62svh] flex-col justify-center py-10 lg:min-h-[78svh]">
            <h2 className="max-w-[19ch] font-display text-[clamp(2.1rem,4vw,4.25rem)]/[1.02] font-medium tracking-[-0.015em] text-balance">{f.title}</h2>
            <p className="mt-5 max-w-[46ch] text-lg/relaxed text-soft">{f.text}</p>
            <Link href={f.link.href} className="mt-6 self-start border-b border-current pb-0.5 font-medium text-link outline-offset-4 outline-focus transition-[border-color] hover:border-transparent focus-visible:outline-3">{f.link.text}</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
