"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { follow } from "@/lib/address";

/** Tells the page when a link changed the words after "?" without leaving the page. */
export function FollowAddress() {
  const words = useSearchParams().toString();
  useEffect(() => follow(words), [words]);
  return null;
}
