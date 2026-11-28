import { serve } from "@hono/node-server";
import { createApp } from "./app";

const port = Number(process.env["PORT"] ?? 8143);
const hostname = process.env["HOST"] ?? "127.0.0.1";

serve({ fetch: createApp().fetch, hostname, port }, () => {
    process.stdout.write(`API on http://${hostname}:${String(port)}\n`);
});
