// Checks on sheet settings: protection, page setup, frozen panes and charts.
import { parseRange } from "@cellwise/grid/model";
import type { ChartType, PageSetup } from "../core/features";
import type { ExerciseSheet } from "../core/sheet";
import { cellsOf, code, fail, pass } from "./shared";
import type {
    ChartCheck,
    CheckContext,
    CheckResult,
    FreezeCheck,
    PageSetupCheck,
    ProtectionCheck,
} from "./types";

/** Whether a cell is locked on its sheet: every cell is, unless its range was unlocked. */
export function isCellLocked(sheet: ExerciseSheet, sheetName: string, addr: string): boolean {
    const state = sheet.features().protection[sheetName];
    const at = parseRange(addr);
    if (!state || !at) return true;
    return !state.unlocked.some((range) => {
        const r = parseRange(range.replace(/\$/g, ""));
        return (
            !!r && at.top >= r.top && at.top <= r.bottom && at.left >= r.left && at.left <= r.right
        );
    });
}

/** Whether editing a cell is blocked by sheet protection. */
export function isProtected(sheet: ExerciseSheet, sheetName: string, addr: string): boolean {
    return (
        (sheet.features().protection[sheetName]?.on ?? false) &&
        isCellLocked(sheet, sheetName, addr)
    );
}

export function checkProtection(check: ProtectionCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const name = check.sheet ?? sheet.firstSheet;
    const state = sheet.features().protection[name];
    const on = check.on ?? true;
    const vars = { sheet: code(name) };
    if ((state?.on ?? false) !== on)
        return fail(
            check,
            "mismatch",
            on
                ? {
                      lead: "{sheet} isn't protected yet.",
                      detail: "Use Protect Sheet on the Review tab.",
                  }
                : {
                      lead: "{sheet} is still protected.",
                      detail: "Use Unprotect Sheet on the Review tab.",
                  },
            vars,
        );
    if (check.password !== undefined && (state?.password ?? false) !== check.password)
        return fail(
            check,
            "mismatch",
            check.password
                ? {
                      lead: "The protection has no password.",
                      detail: "Protect the sheet again with a password.",
                  }
                : {
                      lead: "The protection has a password.",
                      detail: "Protect it without one this time.",
                  },
            vars,
        );
    if (check.unlocked) {
        const ref = sheet.resolve(
            check.unlocked.includes("!") ? check.unlocked : `${name}!${check.unlocked}`,
        );
        const cells = cellsOf(sheet, ref);
        const bad = ref.addrs.findIndex((a) => isCellLocked(sheet, ref.sheet, a));
        if (bad >= 0) {
            const cell = cells[bad] ?? "";
            return fail(
                check,
                "mismatch",
                {
                    lead: "{cell} is locked.",
                    detail: "Unlock the input cells in Format Cells, on the Protection tab, before protecting.",
                },
                { ...vars, cell: code(cell) },
                [cell],
            );
        }
    }
    if (check.locked) {
        const ref = sheet.resolve(
            check.locked.includes("!") ? check.locked : `${name}!${check.locked}`,
        );
        const cells = cellsOf(sheet, ref);
        const bad = ref.addrs.findIndex((a) => !isCellLocked(sheet, ref.sheet, a));
        if (bad >= 0) {
            const cell = cells[bad] ?? "";
            return fail(
                check,
                "mismatch",
                {
                    lead: "{cell} isn't locked.",
                    detail: "Only the input cells should be unlocked.",
                },
                { ...vars, cell: code(cell) },
                [cell],
            );
        }
    }
    return pass();
}

const SETUP_WORDS: Record<keyof PageSetup, string> = {
    orientation: "orientation",
    paper: "paper size",
    printArea: "print area",
    fit: "fit to page",
    scale: "scale",
    printTitles: "print titles",
    margins: "margins",
    gridlines: "gridlines setting",
    headings: "headings setting",
    centerHorizontally: "centring",
    header: "header",
    footer: "footer",
};

const normal = (v: unknown): string =>
    JSON.stringify(v, (_, x: unknown) =>
        typeof x === "string" ? x.replace(/\$/g, "").toUpperCase() : x,
    );

export function checkPageSetup(check: PageSetupCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const name = check.sheet ?? sheet.firstSheet;
    const have: PageSetup = sheet.features().pageSetup[name] ?? {};
    const keys = Object.keys(check.setup) as (keyof PageSetup)[];
    for (const key of keys) {
        const want = check.setup[key];
        const got = key === "orientation" ? (have.orientation ?? "portrait") : have[key];
        if (normal(got ?? null) !== normal(want ?? null))
            return fail(
                check,
                "mismatch",
                {
                    lead: "The {setting} isn't set as asked.",
                    detail: "Open Page Setup and compare it with the task.",
                },
                { setting: SETUP_WORDS[key], sheet: code(name) },
            );
    }
    return pass();
}

export function checkFreeze(check: FreezeCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const name = check.sheet ?? sheet.firstSheet;
    const state = sheet.features().freeze[name] ?? { rows: 0, cols: 0 };
    if (state.rows === check.rows && state.cols === check.cols) return pass();
    const what =
        check.rows && check.cols
            ? `the top ${String(check.rows)} rows and first ${String(check.cols)} columns`
            : check.rows
              ? check.rows === 1
                  ? "the top row"
                  : `the top ${String(check.rows)} rows`
              : check.cols === 1
                ? "the first column"
                : `the first ${String(check.cols)} columns`;
    return fail(
        check,
        "mismatch",
        { lead: "The panes aren't frozen as asked.", detail: "Freeze {what} from the View tab." },
        { what },
    );
}

const CHART_WORDS: Record<ChartType, string> = {
    column: "A column chart.",
    bar: "A bar chart.",
    line: "A line chart.",
    pie: "A pie chart.",
    scatter: "A scatter chart.",
    area: "An area chart.",
    combo: "A combo chart.",
};

export function checkChart(check: ChartCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const name = check.sheet ?? sheet.firstSheet;
    const charts = sheet.features().charts.filter((c) => c.sheet === name);
    const chart = charts.at(-1);
    if (!chart)
        return fail(
            check,
            "missing",
            { lead: "There's no chart yet.", detail: "Select the data and insert one." },
            {},
        );
    const types =
        check.type === undefined ? null : Array.isArray(check.type) ? check.type : [check.type];
    if (types && !types.includes(chart.type))
        return fail(
            check,
            "mismatch",
            { lead: CHART_WORDS[chart.type], detail: "Pick the chart the task asks for." },
            {},
        );
    if (check.range && chart.range.replace(/\$/g, "").toUpperCase() !== check.range.toUpperCase())
        return fail(
            check,
            "mismatch",
            { lead: "The chart reads {have}.", detail: "It should read {range}." },
            { have: code(chart.range), range: code(check.range) },
        );
    return pass();
}
