import { Injectable } from "@nestjs/common";
import { byName, parseQuery, prepare, searchTexts, slugify, type FoundPage, type Searchable, type TextKind } from "@tracker/shared";
import { countries, texts } from "@tracker/shared/data";
import { pages } from "@tracker/shared/texts";

export interface SearchResult {
  country: string;
  slug: string;
  language: string;
  kind: TextKind;
  policy_text_url: string;
  found: FoundPage[];
}

export interface SearchAnswer {
  /** The same words in other languages, which were searched too. */
  also: string[];
  pages: number;
  results: SearchResult[];
  /** The countries whose document does not have the words. */
  missing: string[];
}

@Injectable()
export class SearchService {
  /** Prepared once, when the API starts, so every search is quick. */
  private readonly documents: Searchable[] = texts.map(t => prepare(t, pages[t.id] ?? []));

  search(query: string, slug = ""): SearchAnswer {
    const parts = parseQuery(query);
    const chosen = this.documents.filter(d => !slug || slugify(d.country) === slug);
    const results = searchTexts(chosen, parts).map(({ country, language, kind, found }) => ({
      country, slug: slugify(country), language, kind, policy_text_url: countries.find(c => c.country === country)?.policy_text_url ?? "", found,
    }));
    return {
      also: parts.flatMap(words => words.slice(1)),
      pages: results.reduce((total, r) => total + r.found.length, 0),
      results,
      missing: chosen.filter(d => !results.some(r => r.country === d.country)).sort(byName).map(d => d.country),
    };
  }
}
