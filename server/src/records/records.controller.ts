import { Controller, Get, Header } from "@nestjs/common";
import { resultOf, today } from "@tracker/shared";
import { aiLaws, changes, commitments, topics } from "@tracker/shared/data";
import { CACHE } from "../cache.js";

/** The other records, as they are in the data. */
@Controller()
export class RecordsController {
  /** What the API has, for people who open its address. */
  @Get()
  index() {
    return {
      about: "African AI policy tracker. Built from public sources only. Open the source before you rely on a fact.",
      records: ["/api/countries", "/api/countries/kenya", "/api/topics", "/api/commitments", "/api/ai-laws", "/api/changes"],
      search: "/api/search?q=women",
      downloads: ["/api/downloads/countries.csv", "/api/downloads/topics.csv", "/api/downloads/commitments.csv", "/api/downloads/ai-laws.csv"],
    };
  }

  @Get("topics")
  @Header(...CACHE)
  topics() {
    return topics;
  }

  /** The result is the one for today. A date that passed after the last check is marked as unchecked. */
  @Get("commitments")
  @Header(...CACHE)
  commitments() {
    const day = today();
    return commitments.map(c => ({ ...c, result: resultOf(c, day) }));
  }

  @Get("ai-laws")
  @Header(...CACHE)
  aiLaws() {
    return aiLaws;
  }

  @Get("changes")
  @Header(...CACHE)
  changes() {
    return changes;
  }
}
