import type { APIRoute } from "astro";
import { SITE_INDEXABLE } from "astro:env/server";

// Only a build with SITE_INDEXABLE lets search engines in and lists the sitemap.
export const GET: APIRoute = ({ site }) => {
    const origin = site ?? new URL("http://localhost:8144");
    const body = SITE_INDEXABLE
        ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", origin).href}\n`
        : "User-agent: *\nDisallow: /\n";
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
