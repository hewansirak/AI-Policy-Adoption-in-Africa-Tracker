// The address decides what the page shows.
// "#topics-health" is the topics view on health. "#kenya" opens Kenya over the view behind it.

export const VIEWS = ["overview", "countries", "topics", "commitments", "search", "compare", "method"];

/** Splits an address into a country, or a view and the details after it. */
export function parseAddress(hash, slugs) {
  const name = hash.replace(/^#/, "");
  if (slugs.includes(name)) return { country: name };
  const view = VIEWS.find(v => name === v || name.startsWith(`${v}-`));
  return view ? { view, details: name.slice(view.length + 1) } : { view: "overview", details: "" };
}

/** "kenya-cote-d-ivoire" becomes ["kenya", "cote-d-ivoire"]. */
export function splitSlugs(text, slugs) {
  const next = slugs.filter(s => text === s || text.startsWith(`${s}-`)).sort((a, b) => b.length - a.length)[0];
  return next ? [next, ...splitSlugs(text.slice(next.length + 1), slugs)] : [];
}

/**
 * Follows the address. "views" holds a function for each view that has details to show.
 * "openCountry" and "closeCountry" look after the country panel. "openCountry" gives back the country's name.
 */
export function startRouter({ slugs, views, openCountry, closeCountry }) {
  const site = document.title;
  let current = "", behind = "overview";
  const setTitle = name => { document.title = name ? `${name} | ${site}` : site; };

  const show = (view, details) => {
    for (const section of document.querySelectorAll("[data-view]")) section.hidden = section.dataset.view !== view;
    for (const link of document.querySelectorAll("nav a")) {
      const here = link.hash === `#${view}` && !link.classList.contains("site-name");
      here ? link.setAttribute("aria-current", "page") : link.removeAttribute("aria-current");
      if (!here) continue;
      link.scrollIntoView({ block: "nearest", inline: "nearest" });
      setTitle(view === "overview" ? "" : link.textContent);
    }
    if (view !== current) {
      scrollTo({ top: 0, behavior: "instant" });
      // On the first visit, focus stays where the browser puts it.
      if (current) document.querySelector(`[data-view="${view}"] h1`).focus({ preventScroll: true });
    }
    current = view;
    views[view]?.(details);
  };

  const follow = () => {
    const { country, view, details } = parseAddress(location.hash, slugs);
    if (country) {
      if (!current) show("overview", "");
      return setTitle(openCountry(country));
    }
    behind = location.hash.slice(1) || "overview";
    closeCountry();
    show(view, details);
  };

  addEventListener("hashchange", follow);
  follow();

  // Goes back to the view behind the country panel.
  return () => { location.hash = behind; };
}
