// Writes packages/content/src/listing.ts, the light listing of the catalogue, from the units.
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import { catalog } from "../packages/content/src/catalog";
import { listingOf, listingSource } from "../packages/content/src/listing-of";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PATH = join(REPO, "packages/content/src/listing.ts");

const options = (await resolveConfig(PATH)) ?? {};
const text = await format(listingSource(listingOf(catalog())), { ...options, filepath: PATH });
writeFileSync(PATH, text);
process.stdout.write(`Wrote the listing to ${PATH}.\n`);
