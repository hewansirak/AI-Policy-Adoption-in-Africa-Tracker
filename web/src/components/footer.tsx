import { CORRECTIONS_URL, formatDate } from "@tracker/shared";
import { countries } from "@/lib/data";

export function Footer() {
  const updated = countries.map(c => c.last_checked).sort().at(-1) ?? "";
  return (
    <footer className="bg-sea text-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 md:grid-cols-[1fr_minmax(0,34rem)] md:px-10">
        <p className="max-w-[14ch] font-display text-3xl/tight font-semibold tracking-[-0.03em]">African AI policy tracker</p>
        <div className="space-y-5 text-[#dce1ff]">
          <p>An independent project built from public sources only. It can contain mistakes or miss recent changes, so open the source before you rely on a fact. It does not represent the views of any government or organisation, and it is not legal advice.</p>
          <p className="text-sm">
            Last updated {formatDate(updated)}.{" "}
            <a href={CORRECTIONS_URL} className="text-white underline underline-offset-4 outline-[#ffb3a9] focus-visible:outline-3">Report a mistake</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
