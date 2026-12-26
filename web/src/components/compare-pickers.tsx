"use client";

import { useRouter } from "next/navigation";
import { FIELD } from "@/lib/styles";

const LABELS = ["First country", "Second country", "Third country"];

/** Three menus. Each choice opens its own address, such as "/compare/kenya/nigeria". */
export function ComparePickers({ options, chosen }: { options: { slug: string; name: string }[]; chosen: string[] }) {
  const router = useRouter();
  const choose = (place: number, slug: string) => {
    const next = LABELS.map((_, i) => (i === place ? slug : chosen[i])).filter(Boolean);
    router.push(`/compare/${[...new Set(next)].join("/")}`, { scroll: false });
  };
  return (
    <div className="mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
      {LABELS.map((label, i) => (
        <label key={label} className="block text-sm text-soft">{label}
          <select id={`compare-${i + 1}`} value={chosen[i] ?? ""} onChange={e => choose(i, e.target.value)} className={FIELD}>
            {i === 2 && <option value="">No third country</option>}
            {options.map(o => <option key={o.slug} value={o.slug}>{o.name}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
