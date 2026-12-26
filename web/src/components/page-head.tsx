import type { ReactNode } from "react";
import { TITLE, WIDE } from "@/lib/styles";

/** The title of a page, one sentence about it, and what belongs with them. */
export function PageHead({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className={`${WIDE} pt-8 pb-12 md:pt-14 md:pb-16`}>
      <h1 className={`max-w-[20ch] ${TITLE}`}>{title}</h1>
      {lead && <p className="mt-6 max-w-[60ch] text-lg/relaxed text-soft">{lead}</p>}
      {children}
    </header>
  );
}
