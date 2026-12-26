import { countries } from "./data";

const FIRST = ["kenya", "nigeria"], MOST = 3;

/** The countries named in an address, or none if the address is wrong. One country alone is compared with another. */
export function chooseCountries(slugs: string[]) {
  const named = [...new Set(slugs)];
  const all = named.length > 1 ? named : [...new Set([...named, ...FIRST])].slice(0, 2);
  const found = all.map(slug => countries.find(c => c.slug === slug)).filter(c => c !== undefined);
  return found.length === all.length && found.length <= MOST ? found : [];
}
