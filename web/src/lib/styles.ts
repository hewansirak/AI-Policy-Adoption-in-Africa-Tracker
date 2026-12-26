// Looks that are used in more than one place.
export const WIDE = "mx-auto max-w-[1440px] px-5 md:px-10";

export const TITLE = "font-display text-[clamp(2.25rem,6vw,4.75rem)]/[1.02] font-semibold tracking-[-0.035em] [word-spacing:0.05em] text-balance outline-none";
export const HEADING = "font-display text-[clamp(1.95rem,3.5vw,3.4rem)]/[1.05] font-semibold tracking-[-0.03em] [word-spacing:0.04em] text-balance";
export const SUBHEADING = "font-display text-[clamp(1.5rem,2.2vw,2rem)]/[1.15] font-semibold tracking-[-0.025em] text-balance";

export const LINK = "border-b border-current pb-px font-medium text-link outline-offset-4 outline-focus transition-[border-color] hover:border-transparent focus-visible:outline-3";
export const FIELD = "mt-1 block h-12 w-full rounded-lg border border-soft/60 bg-page px-3 text-base text-ink outline-focus hover:border-ink focus-visible:outline-3";

const PRESS = "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg px-5 text-center font-medium outline-offset-2 outline-focus transition-colors focus-visible:outline-3";
export const BUTTON = `${PRESS} border border-soft/60 text-ink hover:border-ink hover:bg-hover`;
export const MAIN_BUTTON = `${PRESS} bg-link text-white hover:bg-ink`;
