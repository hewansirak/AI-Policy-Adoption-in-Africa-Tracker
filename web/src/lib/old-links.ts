// The first version of the site was one page, with addresses such as "/#kenya" and "/#topics-health". They still work.

/** "kenya-cote-d-ivoire" becomes ["kenya", "cote-d-ivoire"]. */
function splitSlugs(text: string, slugs: string[]): string[] {
  const next = slugs.filter(s => text === s || text.startsWith(`${s}-`)).sort((a, b) => b.length - a.length)[0];
  return next ? [next, ...splitSlugs(text.slice(next.length + 1), slugs)] : [];
}

/** The new address for an old one, or nothing if it is not an old one. */
export function newAddress(hash: string, slugs: string[]): string | undefined {
  const name = hash.replace(/^#/, "");
  if (slugs.includes(name)) return `/countries/${name}`;
  const [, view, details = ""] = /^(countries|topics|commitments|search|compare|method)(?:-(.+))?$/.exec(name) ?? [];
  if (!view) return undefined;
  if (!details) return `/${view}`;
  if (view === "topics") return `/topics/${details}`;
  if (view === "commitments") return `/commitments?country=${details}`;
  if (view === "search") return `/search?${new URLSearchParams({ q: details.replaceAll("-", " ") })}`;
  if (view === "compare") return ["/compare", ...splitSlugs(details, slugs).slice(0, 3)].join("/");
  return `/${view}`;
}
