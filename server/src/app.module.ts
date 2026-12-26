import { Module } from "@nestjs/common";
import { CountriesModule } from "./countries/countries.module.js";
import { DownloadsModule } from "./downloads/downloads.module.js";
import { RecordsController } from "./records/records.controller.js";
import { SearchModule } from "./search/search.module.js";

@Module({ imports: [CountriesModule, SearchModule, DownloadsModule], controllers: [RecordsController] })
export class AppModule {}
