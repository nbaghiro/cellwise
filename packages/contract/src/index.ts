// Request and response schemas shared by the API and the web app.
import { z } from "zod";

export const Health = z.object({ ok: z.literal(true) });
export type Health = z.infer<typeof Health>;
