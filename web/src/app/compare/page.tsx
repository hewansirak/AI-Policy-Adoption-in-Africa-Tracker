import type { Metadata } from "next";
import { Comparison } from "@/components/comparison";
import { chooseCountries } from "@/lib/compare";

export const metadata: Metadata = { title: "Compare", description: "Put two or three African countries side by side: AI policy, topics, laws, agreements and figures." };

export default function Compare() {
  return <Comparison chosen={chooseCountries([])} />;
}
