// A guard that has stopped reporting looks exactly like a clean repo, so each is shown a violation.

import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkBoundaries } from "./check-boundaries";
import type { Rule } from "./check-boundaries";
import { checkJourneys, inventoryJourneys, specTests, surfaceOf } from "./check-e2e-journeys";
import { checkPorts, findPortProblems } from "./check-ports";
import { checkSuppressions, findSuppressions } from "./check-suppressions";
import { PORTS } from "./ports";
import { DEFAULT_PORTS } from "../e2e/urls";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("this repo", () => {
    it("passes every guard", () => {
        expect(checkBoundaries(REPO)).toEqual([]);
        expect(checkSuppressions(REPO)).toEqual([]);
        expect(checkPorts(REPO)).toEqual([]);
        expect(checkJourneys(REPO)).toEqual([]);
    });

    it("starts e2e servers only on listed ports", () => {
        const listed = new Set<number>(Object.values(PORTS));
        expect(Object.values(DEFAULT_PORTS).filter((port) => !listed.has(port))).toEqual([]);
    });
});

describe("boundaries", () => {
    let root: string;
    const TSCONFIG = JSON.stringify({ extends: "../../tsconfig.base.json" });

    function workspace(dir: string, manifest: object) {
        mkdirSync(join(root, dir, "src"), { recursive: true });
        writeFileSync(join(root, dir, "package.json"), JSON.stringify(manifest));
        writeFileSync(join(root, dir, "tsconfig.json"), TSCONFIG);
    }
    const source = (path: string, text: string) => {
        writeFileSync(join(root, path), text);
    };
    const rules = (value: Record<string, Rule>) => {
        source("boundaries.json", JSON.stringify(value));
    };

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), "cellwise-boundaries-"));
        workspace("packages/low", {
            name: "@cellwise/low",
            exports: { ".": "./src/index.ts" },
            dependencies: { zod: "catalog:" },
        });
        workspace("packages/high", {
            name: "@cellwise/high",
            exports: { ".": "./src/index.ts" },
            dependencies: { "@cellwise/low": "workspace:*" },
        });
        workspace("apps/site", {
            name: "@cellwise/site",
            dependencies: { "@cellwise/high": "workspace:*" },
        });
        source("packages/low/src/index.ts", 'import { z } from "zod";\nexport const a = z;\n');
        source("packages/high/src/index.ts", 'export * from "@cellwise/low";\n');
        source("apps/site/src/index.ts", 'import "@cellwise/high";\n');
        rules({
            "packages/low": { internal: [], external: ["zod"], node: false },
            "packages/high": { internal: ["@cellwise/low"], external: [], node: false },
            "apps/site": { internal: ["@cellwise/high"], external: [], node: false },
        });
    });
    afterEach(() => {
        rmSync(root, { recursive: true, force: true });
    });

    it("passes a clean fixture", () => {
        expect(checkBoundaries(root)).toEqual([]);
    });

    it("catches a package reaching up the graph", () => {
        source("packages/low/src/index.ts", 'import "@cellwise/high";\n');
        expect(checkBoundaries(root).join()).toContain("may not import @cellwise/high");
    });

    it("catches a relative path out of a workspace", () => {
        source("packages/low/src/index.ts", 'import "../../high/src/index";\n');
        expect(checkBoundaries(root).join()).toContain("leaves packages/low");
    });

    it("catches a dynamic import", () => {
        source("packages/low/src/index.ts", 'export const a = () => import("@cellwise/high");\n');
        expect(checkBoundaries(root).join()).toContain("may not import @cellwise/high");
    });

    it("catches a type-only import", () => {
        source(
            "packages/low/src/index.ts",
            'import type { X } from "@cellwise/high";\nexport type Y = X;\n',
        );
        expect(checkBoundaries(root).join()).toContain("may not import @cellwise/high");
    });

    it("catches a deep import past a package's exports", () => {
        source("packages/high/src/index.ts", 'export * from "@cellwise/low/src/index";\n');
        expect(checkBoundaries(root).join()).toContain("not something @cellwise/low exports");
    });

    it("catches an undeclared package that only resolves through the root", () => {
        source("packages/low/src/index.ts", 'import "typescript";\n');
        expect(checkBoundaries(root).join()).toContain("typescript is not a dependency");
    });

    it("catches Node builtins in browser-safe code, with or without the prefix", () => {
        source("packages/low/src/index.ts", 'import "node:fs";\nimport "path";\n');
        const errors = checkBoundaries(root);
        expect(errors.filter((e) => e.includes("may not use Node builtins"))).toHaveLength(2);
    });

    it("ignores imports in comments", () => {
        source("packages/low/src/index.ts", '// import "@cellwise/high";\nexport const a = 1;\n');
        expect(checkBoundaries(root)).toEqual([]);
    });

    it("catches a workspace nobody decided about", () => {
        workspace("packages/new", { name: "@cellwise/new" });
        expect(checkBoundaries(root).join()).toContain("not listed in boundaries.json");
    });

    it("catches a package.json dependency the rules don't allow", () => {
        workspace("packages/low", {
            name: "@cellwise/low",
            dependencies: { "@cellwise/high": "workspace:*", react: "1" },
        });
        const errors = checkBoundaries(root).join();
        expect(errors).toContain("may not depend on @cellwise/high");
        expect(errors).toContain("react is not allowed");
    });

    it("catches an internal dependency that isn't workspace:*", () => {
        workspace("packages/high", {
            name: "@cellwise/high",
            dependencies: { "@cellwise/low": "1.0.0" },
        });
        expect(checkBoundaries(root).join()).toContain("must use workspace:*");
    });

    it("catches a cycle in the rules", () => {
        rules({
            "packages/low": { internal: ["@cellwise/high"], external: ["zod"], node: false },
            "packages/high": { internal: ["@cellwise/low"], external: [], node: false },
            "apps/site": { internal: ["@cellwise/high"], external: [], node: false },
        });
        expect(checkBoundaries(root).join()).toContain("dependency cycle");
    });

    it("catches a package depending on an app", () => {
        rules({
            "packages/low": { internal: ["@cellwise/site"], external: ["zod"], node: false },
            "packages/high": { internal: ["@cellwise/low"], external: [], node: false },
            "apps/site": { internal: ["@cellwise/high"], external: [], node: false },
        });
        expect(checkBoundaries(root).join()).toContain("may not depend on app @cellwise/site");
    });

    it.each([
        [{ extends: "../../other.json" }, "must extend"],
        [
            { extends: "../../tsconfig.base.json", compilerOptions: { strict: false } },
            "compilerOptions.strict",
        ],
        [
            { extends: "../../tsconfig.base.json", compilerOptions: { paths: {} } },
            "compilerOptions.paths",
        ],
    ])("catches a weakened tsconfig: %j", (config, message) => {
        source("packages/low/tsconfig.json", JSON.stringify(config));
        expect(checkBoundaries(root).join()).toContain(message);
    });

    it("limits a subpath entry to that subpath", () => {
        workspace("packages/low", {
            name: "@cellwise/low",
            exports: { ".": "./src/index.ts", "./model": "./src/model.ts" },
            dependencies: { zod: "catalog:" },
        });
        rules({
            "packages/low": { internal: [], external: ["zod"], node: false },
            "packages/high": { internal: ["@cellwise/low/model"], external: [], node: false },
            "apps/site": { internal: ["@cellwise/high"], external: [], node: false },
        });
        source("packages/high/src/index.ts", 'export * from "@cellwise/low/model";\n');
        expect(checkBoundaries(root)).toEqual([]);
        source("packages/high/src/index.ts", 'export * from "@cellwise/low";\n');
        expect(checkBoundaries(root).join()).toContain("may import only @cellwise/low/model");
    });

    it("checks the e2e workspace, which may import no other workspace", () => {
        mkdirSync(join(root, "e2e"));
        writeFileSync(
            join(root, "e2e/package.json"),
            JSON.stringify({ name: "@cellwise/e2e", devDependencies: { "@playwright/test": "1" } }),
        );
        writeFileSync(
            join(root, "e2e/tsconfig.json"),
            JSON.stringify({ extends: "../tsconfig.base.json" }),
        );
        source("e2e/a.ts", 'import "@playwright/test";\nimport "node:fs";\n');
        const value = JSON.parse(readFileSync(join(root, "boundaries.json"), "utf8")) as Record<
            string,
            Rule
        >;
        rules({ ...value, e2e: { internal: [], external: [], node: true } });
        expect(checkBoundaries(root)).toEqual([]);
        source("e2e/a.ts", 'import "@cellwise/low";\n');
        expect(checkBoundaries(root).join()).toContain("e2e may not import @cellwise/low");
    });

    it("sees imports in Astro frontmatter", () => {
        mkdirSync(join(root, "apps/site/src/pages"));
        source("apps/site/src/pages/a.astro", '---\nimport "@cellwise/low";\n---\n<p>hi</p>\n');
        expect(checkBoundaries(root).join()).toContain("may not import @cellwise/low");
    });
});

describe("the shared packages", () => {
    it("can't use the DOM or Node, because their tsconfigs leave both out", () => {
        for (const name of ["engine", "exercises", "content", "badges", "brand", "contract"]) {
            const config = JSON.parse(
                readFileSync(join(REPO, "packages", name, "tsconfig.json"), "utf8"),
            ) as {
                compilerOptions?: object;
            };
            expect(config.compilerOptions).toBeUndefined();
        }
    });
});

describe("suppressions", () => {
    const eslintOff = ["eslint", "disable"].join("-");
    const tsOff = ["@ts", "ignore"].join("-");
    it.each([
        `// ${eslintOff}`,
        `// ${tsOff}`,
        ["x as", "any"].join(" "),
        ["x as", "unknown as Y"].join(" "),
    ])("finds %s", (text) => {
        expect(findSuppressions("a.ts", text)).toHaveLength(1);
    });
    it("leaves ordinary code alone", () => {
        expect(findSuppressions("a.ts", "const anything = x as string;")).toEqual([]);
    });
});

describe("ports", () => {
    const known = new Set([8142, 8145]);
    it("finds a port that isn't listed", () => {
        expect(findPortProblems("a.config.ts", "server: { port: 5173 }", known).join()).toContain(
            "5173",
        );
        expect(findPortProblems("a.ts", 'fetch("http://localhost:8300")', known).join()).toContain(
            "8300",
        );
    });
    it("finds a Docker port open beyond loopback", () => {
        const problems = findPortProblems("docker-compose.yml", '      - "8145:5432"\n', known);
        expect(problems.join()).toContain("127.0.0.1 only");
    });
    it("finds an unlisted Docker port", () => {
        const problems = findPortProblems(
            "docker-compose.yml",
            '      - "127.0.0.1:8300:5432"\n',
            known,
        );
        expect(problems.join()).toContain("8300");
    });
    it("requires strictPort in Vite", () => {
        expect(findPortProblems("vite.config.ts", "port: 8142", known).join()).toContain(
            "strictPort",
        );
        expect(findPortProblems("vite.config.ts", "port: 8142, strictPort: true", known)).toEqual(
            [],
        );
    });
    it("requires strictPort in Astro, including shorthand ports", () => {
        const text = 'server: { host: "127.0.0.1", port },';
        expect(findPortProblems("astro.config.mjs", text, known).join()).toContain("strictPort");
        expect(
            findPortProblems(
                "astro.config.mjs",
                `${text} vite: { server: { strictPort: true } }`,
                known,
            ),
        ).toEqual([]);
    });
    it("finds an unlisted port in local.yaml", () => {
        const text = "hosts:\n    cellwise: 8142\n    api.cellwise: 8300 # API\n";
        expect(findPortProblems("local.yaml", text, known).join()).toContain("8300");
    });
    it("accepts listed ports", () => {
        expect(
            findPortProblems("docker-compose.yml", '      - "127.0.0.1:8145:5432"\n', known),
        ).toEqual([]);
    });
});

describe("the compose file", () => {
    it("is read by the port guard", () => {
        const dir = mkdtempSync(join(tmpdir(), "cellwise-ports-"));
        cpSync(join(REPO, "docker-compose.yml"), join(dir, "docker-compose.yml"));
        mkdirSync(join(dir, "apps"));
        mkdirSync(join(dir, "packages"));
        expect(checkPorts(dir)).toEqual([]);
        writeFileSync(join(dir, "docker-compose.yml"), '    ports:\n      - "8300:5432"\n');
        expect(checkPorts(dir).length).toBe(2);
        rmSync(dir, { recursive: true, force: true });
    });
});

describe("journeys", () => {
    it("reads journey ids from inventory rows only", () => {
        const md =
            "| Id | Steps |\n| --- | --- |\n| APP-SHELL-01 | Open |\n| A11Y-AXE-02 | x |\nAPP-SHELL-09 in prose\n";
        expect([...inventoryJourneys(md)]).toEqual(["APP-SHELL-01", "A11Y-AXE-02"]);
    });

    it("reads test titles and their ids, ignoring describe blocks", () => {
        const text = [
            'test.describe("APP-SHELL Top bar", () => {',
            '    test("APP-SHELL-01 opens", async () => {});',
            "    test(",
            '        "APP-SHELL-02 wraps onto its own line",',
            "        notWritten,",
            "    );",
            '    test("an untitled check", notWritten);',
            "});",
        ].join("\n");
        expect(specTests("a.spec.ts", text).map((t) => t.id)).toEqual([
            "APP-SHELL-01",
            "APP-SHELL-02",
            null,
        ]);
    });

    it("maps a journey to its surface", () => {
        expect(surfaceOf("X-SMOKE-03")).toBe("X-SMOKE");
        expect(surfaceOf("A11Y-AXE-01")).toBe("A11Y-AXE");
    });

    it("finds a test without an id and a live journey without a test", () => {
        const dir = mkdtempSync(join(tmpdir(), "cellwise-journeys-"));
        mkdirSync(join(dir, ".docs"));
        mkdirSync(join(dir, "e2e/tests"), { recursive: true });
        writeFileSync(
            join(dir, ".docs/e2e-surfaces.md"),
            "| APP-SHELL-01 | a |\n| APP-SHELL-02 | b |\n",
        );
        writeFileSync(
            join(dir, "e2e/tests/a.spec.ts"),
            'test("APP-SHELL-01 a", f);\ntest("no id here", f);\ntest("APP-SHELL-77 c", f);\n',
        );
        const errors = checkJourneys(dir).join("\n");
        expect(errors).toContain("doesn't start with a journey id");
        expect(errors).toContain("APP-SHELL-77 isn't in");
        expect(errors).toContain("APP-SHELL-02: APP-SHELL is live");
        rmSync(dir, { recursive: true, force: true });
    });
});
