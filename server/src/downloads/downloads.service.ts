import { Injectable, NotFoundException } from "@nestjs/common";
import { aiLawRows, commitmentRows, countryRows, filterCountries, NO_FILTERS, toCsv, today, topicRows, type CsvRow, type Filters } from "@tracker/shared";
import { aiLaws, commitments, countries, topics } from "@tracker/shared/data";

/** Every file that can be downloaded: the name people save, and its rows. */
const FILES: Record<string, { name: string; rows: (filters: Filters) => CsvRow[] }> = {
  countries: { name: "african-ai-policies.csv", rows: filters => countryRows(filterCountries(countries, filters, topics)) },
  topics: { name: "african-ai-policy-topics.csv", rows: () => topicRows(topics, countries) },
  commitments: { name: "african-ai-commitments.csv", rows: () => commitmentRows(commitments, topics, countries, today()) },
  "ai-laws": { name: "african-ai-bills-and-laws.csv", rows: () => aiLawRows(aiLaws) },
};

@Injectable()
export class DownloadsService {
  file(id: string, filters: Partial<Filters>): { name: string; content: string } {
    const file = Object.hasOwn(FILES, id) ? FILES[id] : undefined;
    if (!file) throw new NotFoundException(`There is no file "${id}.csv". Try ${Object.keys(FILES).join(", ")}`);
    // The first character tells Excel that the file has accents.
    return { name: file.name, content: `\ufeff${toCsv(file.rows({ ...NO_FILTERS, ...filters }))}` };
  }
}
