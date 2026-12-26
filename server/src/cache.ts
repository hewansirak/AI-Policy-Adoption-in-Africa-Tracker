/** The data changes only with a new version of the site, so answers may be kept for an hour, and at the edge for a day. */
export const CACHE = ["Cache-Control", "public, max-age=3600, s-maxage=86400"] as const;
