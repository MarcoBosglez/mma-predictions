export const AUTHOR = "Marco Bosquez";
export const GITHUB = "https://github.com/MarcoBosglez";
export const PORTFOLIO = "https://macdmrk.vercel.app";
export const SITE_NAME = "MMA Preds";

// The site's public address, for links that have to be complete: the sitemap, link
// previews, and which page is the original. Vercel fills in its own address. With a
// custom domain, set NEXT_PUBLIC_SITE_URL (https://...) in the Vercel project.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")
).replace(/\/$/, "");
