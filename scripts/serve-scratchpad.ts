// Serves the design references in .scratchpad and .docs. Nothing in the apps depends on this.
// Run with pnpm scratchpad.

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { PORTS } from "./ports";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ALLOWED = [join(ROOT, ".scratchpad") + sep, join(ROOT, ".docs") + sep];
const TYPES: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".woff2": "font/woff2",
};

createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    if (pathname === "/") {
        res.writeHead(302, { Location: "/.scratchpad/app/index.html" }).end();
        return;
    }
    const path = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
    const file = resolve(ROOT, `.${path}`);
    const type = TYPES[extname(file)];
    if (
        !type ||
        !ALLOWED.some((dir) => file.startsWith(dir)) ||
        !existsSync(file) ||
        !statSync(file).isFile()
    ) {
        res.writeHead(404).end("Not found");
        return;
    }
    res.writeHead(200, { "Content-Type": type });
    createReadStream(file).pipe(res);
}).listen(PORTS.scratchpad, "127.0.0.1", () => {
    process.stdout.write(`Scratchpad on http://127.0.0.1:${PORTS.scratchpad}\n`);
});
