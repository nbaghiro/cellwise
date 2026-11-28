// Keeps .docs/e2e-surfaces.md and the e2e specs in step. Fails when:
//   1. a test's title doesn't start with a journey id,
//   2. a test's journey id isn't in the inventory, or two tests share one,
//   3. a surface is live in e2e/src/surfaces.ts but one of its journeys has no test.

import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SURFACES } from "../e2e/src/surfaces";
import type { SurfaceId } from "../e2e/src/surfaces";
import { filesUnder } from "./source-files";

const JOURNEY = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d{2}$/;

/** Journey ids in the inventory: the first cell of each table row. */
export function inventoryJourneys(markdown: string): Set<string> {
    const ids = new Set<string>();
    for (const match of markdown.matchAll(/^\|\s*([A-Z][A-Z0-9-]*-\d{2})\s*\|/gm)) {
        if (match[1]) ids.add(match[1]);
    }
    return ids;
}

export interface SpecTest {
    file: string;
    title: string;
    id: string | null;
}

/** Every `test("...")` in a spec, with the journey id its title starts with. */
export function specTests(file: string, text: string): SpecTest[] {
    const tests: SpecTest[] = [];
    for (const match of text.matchAll(/(?<![.\w])test\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)) {
        const title = match[2] ?? "";
        const first = title.split(" ")[0] ?? "";
        tests.push({ file, title, id: JOURNEY.test(first) ? first : null });
    }
    return tests;
}

/** The surface a journey belongs to: its id without the number. */
export const surfaceOf = (journey: string): string => journey.replace(/-\d{2}$/, "");

export function checkJourneys(root: string): string[] {
    const errors: string[] = [];
    const inventory = inventoryJourneys(readFileSync(join(root, ".docs/e2e-surfaces.md"), "utf8"));
    const tests = [...filesUnder(join(root, "e2e/tests"), /\.spec\.ts$/)].flatMap((file) =>
        specTests(relative(root, file), readFileSync(file, "utf8")),
    );

    const seen = new Map<string, string>();
    for (const test of tests) {
        if (!test.id) {
            errors.push(`${test.file}: "${test.title}" doesn't start with a journey id`);
            continue;
        }
        if (!inventory.has(test.id)) {
            errors.push(`${test.file}: ${test.id} isn't in .docs/e2e-surfaces.md`);
        }
        const other = seen.get(test.id);
        if (other) errors.push(`${test.file}: ${test.id} also has a test in ${other}`);
        seen.set(test.id, test.file);
    }

    for (const journey of inventory) {
        const id = surfaceOf(journey);
        if (!Object.hasOwn(SURFACES, id)) {
            errors.push(`.docs/e2e-surfaces.md: ${journey} belongs to no surface in surfaces.ts`);
        } else if (SURFACES[id as SurfaceId].live && !seen.has(journey)) {
            errors.push(`${journey}: ${id} is live, but this journey has no test`);
        }
    }
    return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const errors = checkJourneys(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
    if (errors.length) {
        process.stderr.write(`Journey check failed:\n${errors.map((e) => `  ${e}`).join("\n")}\n`);
        process.exit(1);
    }
    process.stdout.write("Every live journey has a test, and every test has a journey.\n");
}
