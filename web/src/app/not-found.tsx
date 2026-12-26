import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { LINK } from "@/lib/styles";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <PageHead title="This page was not found" lead={<>The address may have changed. Go to the <Link href="/" className={LINK}>map</Link> or the <Link href="/countries" className={LINK}>list of countries</Link>.</>} />;
}
