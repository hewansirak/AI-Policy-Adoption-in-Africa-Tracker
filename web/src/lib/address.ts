"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// The words after "?" in the address hold what was chosen on a page, so it can be shared and the back button works.
const PAUSE = 250;
const listeners = new Set<() => void>();
let typed: string | undefined, written = "", timer = 0;

const tell = () => listeners.forEach(listen => listen());

/** The back button was pressed: the address decides again. */
function forget() {
  clearTimeout(timer);
  typed = undefined;
  tell();
}

/** A link changed the words. The words this page wrote itself are known already. */
export const follow = (words: string) => { if (words !== written) forget(); };

function listen(listener: () => void) {
  listeners.add(listener);
  addEventListener("popstate", forget);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) removeEventListener("popstate", forget);
  };
}

/** Shows the choice at once, and writes it to the address after a short pause. Browsers limit how often an address can change. */
function write(words: Record<string, string>) {
  const kept = new URLSearchParams(Object.entries(words).filter(([, value]) => value)), page = location.pathname;
  const search = kept.size ? `?${kept}` : "";
  typed = search;
  tell();
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (location.pathname === page) {
      written = String(kept);
      window.history.replaceState(null, "", (search || page) + location.hash);
    }
    typed = undefined;
  }, PAUSE);
}

/** What was chosen, and a function that changes it. On the server nothing is chosen yet. */
export function useAddress<Name extends string>(names: readonly Name[]) {
  const search = useSyncExternalStore(listen, () => typed ?? location.search, () => "");
  const words = useMemo(() => {
    const all = new URLSearchParams(search);
    return Object.fromEntries(names.map(name => [name, all.get(name) ?? ""])) as Record<Name, string>;
  }, [search, names]);
  const change = useCallback((next: Partial<Record<Name, string>>) => write({ ...words, ...next }), [words]);
  return [words, change] as const;
}
