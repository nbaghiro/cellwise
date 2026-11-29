import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashFiles, unitsToReplay } from "./check-content";
import { planFor } from "./e2e-changed";
import { readOwner, releaseLock, tryLock } from "./e2e-lock";
import { chooseProjects, forcedEnv, surfaceGrep } from "./e2e-run";
import { isFullRun } from "./e2e";
import { parseSurfaceArgs } from "./e2e-surface";
import { scopeOf } from "./pre-commit";

describe("surface runs", () => {
    it("greps the journeys of the surfaces named and nothing else", () => {
        const grep = new RegExp(surfaceGrep(["APP-SHELL", "GRID-FILL"]));
        expect(grep.test("APP-SHELL Top bar APP-SHELL-01 shows the mark")).toBe(true);
        expect(grep.test("GRID-FILL Fill down GRID-FILL-12 fills right")).toBe(true);
        expect(grep.test("A11Y-SHELL axe A11Y-SHELL-01 has no violations")).toBe(false);
        expect(grep.test("APP-SHELLS-01 something")).toBe(false);
    });

    it("prefers the default Chromium projects, and adds the rest with --all-browsers", () => {
        const matching = new Set(["web", "web-webkit", "web-mobile", "web-build"]);
        expect(chooseProjects(matching, false)).toEqual(["web"]);
        expect(chooseProjects(matching, true)).toEqual([
            "web",
            "web-build",
            "web-mobile",
            "web-webkit",
        ]);
        expect(chooseProjects(new Set(["web-build", "web-webkit"]), false)).toEqual(["web-build"]);
    });

    it("parses ids, the browsers flag and Playwright flags", () => {
        expect(
            parseSurfaceArgs(["--", "app-shell,GRID-FILL", "--all-browsers", "--headed"]),
        ).toEqual({
            ids: ["APP-SHELL", "GRID-FILL"],
            unknown: [],
            allBrowsers: true,
            extra: ["--headed"],
        });
        expect(parseSurfaceArgs(["NOPE"]).unknown).toEqual(["NOPE"]);
    });

    it("adds forced surfaces to any already set", () => {
        const before = process.env["CELLWISE_E2E_FORCE"];
        process.env["CELLWISE_E2E_FORCE"] = "M8";
        expect(forcedEnv(["APP-SHELL"])["CELLWISE_E2E_FORCE"]).toBe("M8,APP-SHELL");
        if (before === undefined) delete process.env["CELLWISE_E2E_FORCE"];
        else process.env["CELLWISE_E2E_FORCE"] = before;
    });
});

describe("full e2e runs", () => {
    it("counts a run as full only when nothing narrows it", () => {
        expect(isFullRun([])).toBe(true);
        expect(isFullRun(["--workers", "2", "--reporter=list"])).toBe(true);
        expect(isFullRun(["--project=site"])).toBe(false);
        expect(isFullRun(["--grep", "APP"])).toBe(false);
        expect(isFullRun(["tests/web/grid-fill.spec.ts"])).toBe(false);
        expect(isFullRun(["grid-fill"])).toBe(false);
    });
});

describe("changed runs", () => {
    const spec = 'surface("GRID-FILL", () => { test("GRID-FILL-01 fills", async () => {}); });';
    const plan = (...files: string[]) => planFor(files, () => spec);

    it("maps app folders to their surfaces, live ones only", () => {
        const result = plan("apps/web/src/shell/top-bar.tsx");
        expect(result.all).toBe(false);
        expect(result.ids).toContain("APP-SHELL");
        expect(result.ids).not.toContain("GRID-FILL");
        expect(plan("apps/site/src/pages/index.astro").ids).toContain("SITE-HERO");
        expect(plan("apps/api/src/app.ts").ids).not.toContain("ACCT-WEEKLY");
    });

    it("forces the surfaces of a changed spec", () => {
        expect(plan("e2e/tests/web/grid-fill.spec.ts")).toEqual({
            all: false,
            ids: ["GRID-FILL"],
            force: ["GRID-FILL"],
        });
    });

    it("falls back to the whole suite for shared packages and unknown files", () => {
        expect(plan("packages/engine/src/eval.ts")).toMatchObject({ all: true });
        expect(plan("e2e/src/support/grid.ts")).toMatchObject({ all: true });
        expect(plan("somewhere/new.ts")).toMatchObject({ all: true });
    });

    it("ignores unit tests, docs and the guards", () => {
        expect(
            plan("packages/engine/src/eval.test.ts", ".docs/plan.md", "scripts/ports.ts"),
        ).toEqual({ all: false, ids: [], force: [] });
    });
});

describe("the full-suite lock", () => {
    let dir: string;
    let path: string;
    const me = { pid: process.pid, cwd: "here", started: "now" };

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "cellwise-lock-"));
        path = join(dir, "e2e.lock");
    });

    afterEach(() => {
        rmSync(dir, { recursive: true, force: true });
    });

    it("takes a free lock and releases only its own", () => {
        expect(tryLock(path, me)).toBeNull();
        expect(readOwner(path)?.pid).toBe(process.pid);
        releaseLock(path, process.pid + 1);
        expect(readOwner(path)).not.toBeNull();
        releaseLock(path);
        expect(readOwner(path)).toBeNull();
    });

    it("reports a live owner and clears a dead one", () => {
        writeFileSync(path, JSON.stringify({ pid: process.ppid, cwd: "there", started: "then" }));
        expect(tryLock(path, me)?.cwd).toBe("there");
        // Pids this high aren't handed out, so this owner is gone.
        writeFileSync(path, JSON.stringify({ pid: 2 ** 22 + 7, cwd: "gone", started: "then" }));
        expect(tryLock(path, me)).toBeNull();
        expect(readOwner(path)?.cwd).toBe("here");
    });
});

describe("the content cache", () => {
    it("hashes paths and contents", () => {
        const dir = mkdtempSync(join(tmpdir(), "cellwise-hash-"));
        const file = join(dir, "a.ts");
        writeFileSync(file, "one");
        const first = hashFiles(dir, [file]);
        writeFileSync(file, "two");
        expect(hashFiles(dir, [file])).not.toBe(first);
        rmSync(dir, { recursive: true, force: true });
    });

    it("replays changed units, or every unit when a shared file changed", () => {
        const cache = { shared: "s", units: { a: "1", b: "2" } };
        expect([...unitsToReplay({ shared: "s", units: { a: "1", b: "3" } }, cache)]).toEqual([
            "b",
        ]);
        expect([...unitsToReplay({ shared: "t", units: { a: "1", b: "2" } }, cache)]).toEqual([
            "a",
            "b",
        ]);
        expect([...unitsToReplay({ shared: "s", units: { a: "1" } }, null)]).toEqual(["a"]);
    });
});

describe("pre-commit scope", () => {
    it("scopes to the workspaces touched, and the scripts when they read the file", () => {
        const web = scopeOf(["apps/web/src/lib/dates.ts"]);
        expect(web.workspaces.map((w) => w.dir)).toEqual(["apps/web"]);
        expect(web.root).toBe(false);
        expect(scopeOf(["apps/web/src/testids.ts"]).root).toBe(true);
        expect(scopeOf(["packages/engine/src/eval.ts"]).root).toBe(true);
        expect(scopeOf(["AGENTS.md"])).toEqual({ workspaces: [], root: false });
    });
});
