import type { Metadata } from "next";
import { listWords } from "@tracker/shared";
import { PageHead } from "@/components/page-head";
import { TextSearch } from "@/components/text-search";
import { texts } from "@/lib/data";
import { WIDE } from "@/lib/styles";

export const metadata: Metadata = { title: "Search", description: "Search inside the national AI policies of African countries, in five languages at once." };

export default function Search() {
  const languages = [...new Set(texts.flatMap(t => t.language.split(" and ")))].sort();
  const pages = texts.reduce((total, t) => total + t.pages, 0).toLocaleString("en");
  return (
    <>
      <PageHead title="Search inside the policies" lead={`${texts.length} documents and ${pages} pages, in ${listWords(languages)}. A search in one language also finds common words in the others.`} />
      <div className={`${WIDE} pb-24`}>
        <TextSearch countries={texts.map(t => t.country).sort((a, b) => a.localeCompare(b, "en"))} />
        <p className="mt-14 max-w-[75ch] border-t border-line pt-6 text-[15px] text-soft">Every word must be on the same page. Put quotation marks around an exact phrase. The text comes from the PDF files by script, so tables and pictures may be incomplete.</p>
      </div>
    </>
  );
}
