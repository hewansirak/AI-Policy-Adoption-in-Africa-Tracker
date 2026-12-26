import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopicAnswers } from "@/components/topic-answers";
import { topics } from "@/lib/data";

export const metadata: Metadata = { title: "Topics", description: "What African AI policies say about health, farming, jobs, languages and more, in their own words." };

/** Starts with the first topic. */
export default function Topics() {
  return <TopicAnswers topic={topics.topics[0] ?? notFound()} />;
}
