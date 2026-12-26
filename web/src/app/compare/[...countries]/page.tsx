import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listWords } from "@tracker/shared";
import { Comparison } from "@/components/comparison";
import { chooseCountries } from "@/lib/compare";

// Built the first time someone opens one.
export const generateStaticParams = () => [];

const find = async (params: Promise<{ countries: string[] }>) => {
  const chosen = chooseCountries((await params).countries);
  return chosen.length ? chosen : notFound();
};

export async function generateMetadata({ params }: PageProps<"/compare/[...countries]">): Promise<Metadata> {
  const names = listWords((await find(params)).map(c => c.country));
  return { title: `Compare ${names}`, description: `The AI policies, laws and figures of ${names}, side by side.`, robots: { index: false } };
}

export default async function CompareChosen({ params }: PageProps<"/compare/[...countries]">) {
  return <Comparison chosen={await find(params)} />;
}
