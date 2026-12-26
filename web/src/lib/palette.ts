import type { Colour } from "@tracker/shared";

// Tailwind reads these names from the source, so they are written out in full.
export const FILL: Record<Colour, string> = { s0: "fill-s0", s1: "fill-s1", s2: "fill-s2", s3: "fill-s3", s4: "fill-s4", s5: "fill-s5", s6: "fill-s6" };
export const BACKGROUND: Record<Colour, string> = { s0: "bg-s0", s1: "bg-s1", s2: "bg-s2", s3: "bg-s3", s4: "bg-s4", s5: "bg-s5", s6: "bg-s6" };

/** Letters on the strongest and the palest colours. The other colours take dark letters in both themes. */
export const LETTERS: Record<Colour, string> = {
  s0: "fill-[#10163a]", s1: "fill-white dark:fill-[#10163a]", s2: "fill-white dark:fill-[#10163a]",
  s3: "fill-[#10163a]", s4: "fill-[#10163a]", s5: "fill-[#10163a]", s6: "fill-[#10163a] dark:fill-white",
};
