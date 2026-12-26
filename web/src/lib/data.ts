import "server-only";
import { today } from "@tracker/shared";

export * from "@tracker/shared/data";

/** The day of the build. Pages are built again every day, so results that depend on the date stay right. */
export const day = () => today();
export const DAILY = 86_400;
