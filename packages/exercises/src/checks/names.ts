// Defined names and tables, read from the engine.
import { functionsIn, formulaTokens, cellsOf, code, fail, pass } from "./shared";
import type { CheckContext, CheckResult, NameCheck, TableCheck } from "./types";

/** "Sheet1!$G$1", "='Sheet1'!G1" and "sheet1!g1" all read as "SHEET1!G1". */
export function normalizeRef(text: string): string {
    return text
        .replace(/^=/, "")
        .replace(/\$/g, "")
        .replace(/'((?:[^']|'')+)'!/g, (_, sheet: string) => `${sheet.replace(/''/g, "'")}!`)
        .toUpperCase();
}

export function checkName(check: NameCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const scope = check.scope ?? null;
    const found = sheet.engine
        .listNames()
        .find((n) => n.name.toUpperCase() === check.name.toUpperCase() && n.scope === scope);
    const vars = { name: code(check.name) };
    if (!found)
        return fail(
            check,
            "missing",
            {
                lead: "There's no name {name} yet.",
                detail: "Select the cells, type the name in the Name Box and press Enter.",
            },
            vars,
        );
    if (check.refersTo) {
        const want = normalizeRef(check.refersTo);
        const have = normalizeRef(found.refersTo);
        const bare = (t: string) => t.slice(t.lastIndexOf("!") + 1);
        const ok =
            have === want ||
            (!want.includes("!") &&
                bare(have) === want &&
                have.startsWith(`${sheet.firstSheet.toUpperCase()}!`));
        if (!ok)
            return fail(
                check,
                "mismatch",
                { lead: "{name} refers to {have}.", detail: "It should cover {want}." },
                {
                    ...vars,
                    have: code(found.refersTo.replace(/^=/, "")),
                    want: code(check.refersTo),
                },
            );
    }
    if (check.usedIn) {
        const ref = sheet.resolve(check.usedIn);
        const names = cellsOf(sheet, ref);
        for (const [i, addr] of ref.addrs.entries()) {
            const formula = sheet.getFormula(ref.sheet, addr) ?? "";
            const uses = (formulaTokens(formula) ?? []).some(
                (t) =>
                    t.type === "name" &&
                    t.text.toUpperCase() === check.name.toUpperCase() &&
                    !functionsIn(formula).includes(t.text.toUpperCase()),
            );
            if (!uses) {
                const cell = names[i] ?? addr;
                return fail(
                    check,
                    "unused",
                    {
                        lead: "{cell} doesn't use {name}.",
                        detail: "Write {name} in the formula instead of the address.",
                    },
                    { ...vars, cell: code(cell) },
                    [cell],
                );
            }
        }
    }
    return pass();
}

export function checkTable(check: TableCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const tables = sheet.engine.tables();
    const wanted = check.range
        ? sheet.resolve(check.sheet ? `${check.sheet}!${check.range}` : check.range)
        : null;
    const match = tables.find(
        (t) =>
            (!check.name || t.name.toUpperCase() === check.name.toUpperCase()) &&
            (!wanted || (t.sheet === wanted.sheet && t.range === wanted.range)),
    );
    if (match) return pass();
    const named = check.name
        ? tables.find((t) => t.name.toUpperCase() === check.name?.toUpperCase())
        : null;
    if (named)
        return fail(
            check,
            "mismatch",
            { lead: "{name} covers {have}.", detail: "It should cover {range}, headers included." },
            { name: code(named.name), have: code(named.range), range: code(check.range ?? "") },
        );
    const covering =
        wanted && tables.find((t) => t.sheet === wanted.sheet && t.range === wanted.range);
    if (covering && check.name)
        return fail(
            check,
            "mismatch",
            {
                lead: "The table is called {have}.",
                detail: "Rename it {name} on the Table Design tab.",
            },
            { have: code(covering.name), name: code(check.name) },
        );
    return fail(
        check,
        "missing",
        {
            lead: "There's no table on {range} yet.",
            detail: "Select the data and use Format as Table.",
        },
        { range: code(check.range ?? "the data") },
    );
}
