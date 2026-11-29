// Number formats and bold, however they were applied: shortcut, ribbon or Format Cells.
import { formatValue } from "@cellwise/grid/model";
import { cellsOf, code, fail, pass } from "./shared";
import type { CheckContext, CheckResult, FormatCheck } from "./types";

const FORMAT_WORDS: Record<string, string> = {
    general: "General",
    currency: "currency",
    percent: "a percentage",
    number: "a number with two decimals",
    integer: "a whole number",
    date: "a date",
    time: "a time",
    duration: "a duration",
};

export function checkFormat(check: FormatCheck, ctx: CheckContext): CheckResult {
    const { sheet } = ctx;
    const ref = sheet.resolve(check.cells);
    const names = cellsOf(sheet, ref);
    for (const [i, addr] of ref.addrs.entries()) {
        const cell = names[i] ?? addr;
        const format = sheet.getFormat(ref.sheet, addr);
        if (check.number && (format.number ?? "general") !== check.number)
            return fail(
                check,
                "format",
                {
                    lead: "{cell} isn't shown as {format} yet.",
                    detail: "Select it and apply the format.",
                },
                { cell: code(cell), format: FORMAT_WORDS[check.number] ?? check.number },
                [cell],
            );
        if (check.code !== undefined) {
            const value = sheet.getValue(ref.sheet, addr);
            const shown = sheet.display(ref.sheet, addr);
            const want = formatValue(value, { code: check.code });
            if ((format.code ?? "") !== check.code && shown !== want)
                return fail(
                    check,
                    "format",
                    {
                        lead: "{cell} shows {shown}, not {want}.",
                        detail: "Open Format Cells, choose Custom and type the code `{code}`.",
                    },
                    {
                        cell: code(cell),
                        shown: code(shown || "nothing"),
                        want: code(want),
                        code: check.code,
                    },
                    [cell],
                );
        }
        if (check.bold !== undefined && (format.bold ?? false) !== check.bold)
            return fail(
                check,
                "format",
                check.bold
                    ? { lead: "{cell} isn't bold yet.", detail: "Select it and make it bold." }
                    : { lead: "{cell} is still bold.", detail: "Turn bold off for it." },
                { cell: code(cell) },
                [cell],
            );
    }
    return pass(names);
}
