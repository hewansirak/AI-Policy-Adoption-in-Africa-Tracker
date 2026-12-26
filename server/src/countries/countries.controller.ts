import { Controller, Get, Header, Param } from "@nestjs/common";
import { CACHE } from "../cache.js";
import { CountriesService } from "./countries.service.js";

@Controller("countries")
export class CountriesController {
  constructor(private readonly countries: CountriesService) {}

  @Get()
  @Header(...CACHE)
  all() {
    return this.countries.all();
  }

  @Get(":slug")
  @Header(...CACHE)
  one(@Param("slug") slug: string) {
    return this.countries.one(slug);
  }
}
