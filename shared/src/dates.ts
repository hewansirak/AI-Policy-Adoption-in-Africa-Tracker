import { formatDate } from "./format.js";
import type { Commitment, Result } from "./types.js";

/** Today on this computer, as "2026-12-23". */
export function today(now = new Date()): string {
  const two = (number: number) => String(number).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The last day a date covers: "2026" becomes "2026-12-31". */
export function lastDay(date: string): string {
  const [year, month] = date.split("-");
  if (!month) return `${year}-12-31`;
  return date.length === 7 ? `${date}-${new Date(Number(year), Number(month), 0).getDate()}` : date;
}

/** "by the end of 2026", "by April 2027" or "by 24 April 2027". */
export const dueBy = (date: string) => `by ${date.length === 4 ? "the end of " : ""}${formatDate(date)}`;

/** The result of a commitment today. One that fell due after the last check needs a new check. */
export const resultOf = (commitment: Pick<Commitment, "result" | "due">, day: string): Result | "unchecked" =>
  commitment.result === "notdue" && lastDay(commitment.due) < day ? "unchecked" : commitment.result;
