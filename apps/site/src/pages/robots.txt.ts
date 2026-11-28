import type { APIRoute } from "astro";

// Staging builds keep search engines out entirely; every other build lists the sitemap.
export const GET: APIRoute = ({ site }) => {
    const origin = site ?? new URL("http://localhost:8144");
    const body = origin.hostname.includes("staging")
        ? "User-agent: *\nDisallow: /\n"
        : `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", origin).href}\n`;
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
