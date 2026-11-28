import type { APIRoute, GetStaticPaths } from "astro";
import { UNITS } from "../../content";
import { renderImage } from "../../og/image";

export const getStaticPaths = (() =>
    ["home", "pricing", ...UNITS.map((unit) => unit.slug)].map((slug) => ({
        params: { slug },
    }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
    const png = await renderImage(params["slug"] ?? "");
    return new Response(png, {
        headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
    });
};
