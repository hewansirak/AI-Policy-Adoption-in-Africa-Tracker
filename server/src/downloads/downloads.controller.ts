import { Controller, Get, Header, Param, Query, StreamableFile } from "@nestjs/common";
import type { Filters } from "@tracker/shared";
import { CACHE } from "../cache.js";
import { DownloadsService } from "./downloads.service.js";

const WORDS = ["query", "group", "region", "year", "sort"] as const;

@Controller("downloads")
export class DownloadsController {
  constructor(private readonly downloads: DownloadsService) {}

  /** A CSV file. The list of countries takes the same filters as its page, such as ?region=East */
  @Get(":id.csv")
  @Header(...CACHE)
  file(@Param("id") id: string, @Query() asked: Record<string, unknown>) {
    const filters: Partial<Filters> = { disagree: asked.disagree === "true" };
    for (const word of WORDS) {
      const value = asked[word];
      if (typeof value === "string") filters[word] = value;
    }
    const { name, content } = this.downloads.file(id, filters);
    return new StreamableFile(Buffer.from(content), { type: "text/csv; charset=utf-8", disposition: `attachment; filename="${name}"` });
  }
}
