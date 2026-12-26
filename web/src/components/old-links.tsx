"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { newAddress } from "@/lib/old-links";

/** Sends people who follow a link to the first version of the site to the right page. */
export function OldLinks({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  useEffect(() => {
    const move = () => {
      const address = newAddress(location.hash, slugs);
      if (address) router.replace(address);
    };
    move();
    addEventListener("hashchange", move);
    return () => removeEventListener("hashchange", move);
  }, [router, slugs]);
  return null;
}
