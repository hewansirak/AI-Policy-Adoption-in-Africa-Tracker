"use client";

import { useState } from "react";
import { BUTTON } from "@/lib/styles";

/** Copies a text, and says so on the button for a moment. */
export function CopyButton({ text, done, children }: { text: string; done: string; children: string }) {
  const [message, setMessage] = useState("");
  const say = (words: string) => {
    setMessage(words);
    setTimeout(() => setMessage(""), 2500);
  };
  return <button type="button" aria-live="polite" className={BUTTON} onClick={() => navigator.clipboard.writeText(text).then(() => say(done), () => say("Copying was blocked"))}>{message || children}</button>;
}
