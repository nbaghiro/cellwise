import { serve } from "@hono/node-server";
import { createApp } from "./app";

const port = Number(process.env["PORT"] ?? 8143);

serve({ fetch: createApp().fetch, hostname: "127.0.0.1", port }, () => {
    process.stdout.write(`API on http://127.0.0.1:${String(port)}\n`);
});
