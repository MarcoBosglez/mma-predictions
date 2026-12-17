import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Every page can be in search results.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
