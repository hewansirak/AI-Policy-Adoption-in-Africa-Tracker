import { BadRequestException, Controller, Get, Header, Query } from "@nestjs/common";
import { slugify } from "@tracker/shared";
import { texts } from "@tracker/shared/data";
import { CACHE } from "../cache.js";
import { SearchService } from "./search.service.js";

const LONGEST = 200;

@Controller("search")
export class SearchController {
  constructor(private readonly documents: SearchService) {}

  /** Finds words inside the policy texts, such as /api/search?q=facial+recognition&country=kenya */
  @Get()
  @Header(...CACHE)
  search(@Query("q") query?: unknown, @Query("country") country?: unknown) {
    if (typeof query !== "string" || !query.trim()) throw new BadRequestException('Add the words to find, such as "?q=women"');
    if (query.length > LONGEST) throw new BadRequestException(`Use at most ${LONGEST} characters`);
    if (country && !texts.some(t => slugify(t.country) === country)) throw new BadRequestException("There is no document for that country");
    return this.documents.search(query, country as string | undefined);
  }
}
