// Dates in the data are "2026", "2026-04" or "2026-04-09".
import { formatDate } from "./format.js";

/** Today on this computer, as "2026-12-23". */
export function today(now = new Date()) {
  const two = number => String(number).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The last day a date covers: "2026" becomes "2026-12-31". */
export function lastDay(date) {
  const [year, month] = date.split("-");
  if (!month) return `${year}-12-31`;
  return date.length === 7 ? `${date}-${new Date(year, month, 0).getDate()}` : date;
}

/** "by the end of 2026", "by April 2027" or "by 24 April 2027". */
export const dueBy = date => `by ${date.length === 4 ? "the end of " : ""}${formatDate(date)}`;

/** The result of a commitment today. One that fell due after the last check needs a new check. */
export const resultOf = (commitment, day) =>
  commitment.result === "notdue" && lastDay(commitment.due) < day ? "unchecked" : commitment.result;
