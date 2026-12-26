import { Module } from "@nestjs/common";
import { CountriesModule } from "./countries/countries.module.js";

@Module({ imports: [CountriesModule] })
export class AppModule {}
