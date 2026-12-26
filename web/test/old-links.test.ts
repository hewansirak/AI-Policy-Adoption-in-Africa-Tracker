import { expect, test } from "vitest";
import { newAddress } from "../src/lib/old-links.js";

const slugs = ["kenya", "ghana", "guinea", "guinea-bissau", "cote-d-ivoire"];

test.each([
  ["#kenya", "/countries/kenya"],
  ["#countries", "/countries"],
  ["#topics-health", "/topics/health"],
  ["#commitments-zimbabwe", "/commitments?country=zimbabwe"],
  ["#search-facial-recognition", "/search?q=facial+recognition"],
  ["#compare-guinea-bissau-cote-d-ivoire-kenya", "/compare/guinea-bissau/cote-d-ivoire/kenya"],
  ["#method", "/method"],
  ["#overview", undefined],
  ["#map", undefined],
  ["", undefined],
])("%s goes to %s", (old, address) => expect(newAddress(old, slugs)).toBe(address));
