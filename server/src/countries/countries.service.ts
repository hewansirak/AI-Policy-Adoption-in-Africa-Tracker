import { Injectable, NotFoundException } from "@nestjs/common";
import type { Country } from "@tracker/shared";
import { countries } from "@tracker/shared/data";

@Injectable()
export class CountriesService {
  all(): Country[] {
    return countries;
  }

  one(slug: string): Country {
    const country = countries.find(c => c.slug === slug);
    if (!country) throw new NotFoundException(`There is no country with the address "${slug}"`);
    return country;
  }
}
