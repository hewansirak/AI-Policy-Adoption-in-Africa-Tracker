"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const PAGES = [
  ["/countries", "Countries"],
  ["/topics", "Topics"],
  ["/commitments", "Commitments"],
  ["/search", "Search"],
  ["/compare", "Compare"],
  ["/method", "Method"],
] as const;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 bg-page after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-page after:to-transparent"
      onKeyDown={event => event.key === "Escape" && setOpen(false)}>
      <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-6 px-5 md:px-10">
        <Link href="/" onClick={() => setOpen(false)} className="shrink-0 font-display text-[19px] font-semibold tracking-[-0.02em] outline-offset-4 outline-focus focus-visible:outline-3">
          African AI policy tracker
        </Link>
        <button type="button" aria-expanded={open} aria-controls="pages" onClick={() => setOpen(!open)} className="-mr-2 h-11 cursor-pointer px-2 font-medium outline-focus focus-visible:outline-3 md:hidden">
          {open ? "Close" : "Menu"}
        </button>
        <nav id="pages" aria-label="Pages" className={`max-md:absolute max-md:inset-x-0 max-md:top-full max-md:z-10 max-md:h-[calc(100dvh-4.5rem)] max-md:flex-col max-md:bg-page max-md:px-5 max-md:pt-4 md:flex md:gap-4.5 lg:gap-7 md:text-[15px] ${open ? "flex" : "max-md:hidden"}`}>
          {PAGES.map(([href, name]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={path.startsWith(href) ? "page" : undefined}
              className="relative outline-focus after:origin-left after:bg-current after:transition-transform after:duration-300 focus-visible:outline-3 max-md:border-b max-md:border-line max-md:py-3 max-md:font-display max-md:text-4xl max-md:aria-[current=page]:text-link md:py-2 md:after:absolute md:after:inset-x-0 md:after:bottom-1 md:after:h-px md:after:scale-x-0 md:hover:after:scale-x-100 md:aria-[current=page]:after:scale-x-100">
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
