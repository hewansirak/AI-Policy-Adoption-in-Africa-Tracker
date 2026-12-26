import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopicAnswers } from "@/components/topic-answers";
import { topics } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => topics.topics.map(({ id }) => ({ id }));

const find = async (params: Promise<{ id: string }>) => {
  const { id } = await params;
  return topics.topics.find(t => t.id === id) ?? notFound();
};

export async function generateMetadata({ params }: PageProps<"/topics/[id]">): Promise<Metadata> {
  const { name, question } = await find(params);
  return { title: name, description: `${question} The answer from each African AI policy, in its own words.` };
}

export default async function TopicPage({ params }: PageProps<"/topics/[id]">) {
  return <TopicAnswers topic={await find(params)} />;
}
