// The records in data/, with everything about one country joined together.
import aiLawRecords from "@tracker/data/ai-laws.json" with { type: "json" };
import changeRecords from "@tracker/data/changes.json" with { type: "json" };
import commitmentRecords from "@tracker/data/commitments.json" with { type: "json" };
import contextRecords from "@tracker/data/context.json" with { type: "json" };
import countryRecords from "@tracker/data/countries.json" with { type: "json" };
import shapeRecords from "@tracker/data/shapes.json" with { type: "json" };
import textRecords from "@tracker/data/texts.json" with { type: "json" };
import topicRecords from "@tracker/data/topics.json" with { type: "json" };
import { joinCountries } from "./join.js";
import type { AiLaw, Change, Commitment, Context, CountryRecord, PolicyText, Shape, Topics } from "./types.js";

// "npm run check" makes sure that the files have these shapes.
export const aiLaws = aiLawRecords as AiLaw[];
export const changes = changeRecords as Change[];
export const commitments = commitmentRecords as Commitment[];
export const shapes = shapeRecords as Shape[];
export const texts = textRecords as PolicyText[];
export const topics = topicRecords as unknown as Topics;
export const countries = joinCountries({ records: countryRecords as CountryRecord[], context: contextRecords as Context[], texts, aiLaws });
