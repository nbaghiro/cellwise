import type { ExerciseSheet } from "@cellwise/exercises";

/** Puts a sheet back to a copy taken earlier: inputs, formats and feature state, in one batch. */
export function restoreSheet(sheet: ExerciseSheet, from: ExerciseSheet): void {
    const pages = new Set(from.sheets());
    sheet.batch(() => {
        for (const name of sheet.sheets()) {
            const before = pages.has(name) ? from.usedCells(name) : [];
            for (const addr of new Set([...sheet.usedCells(name), ...before])) {
                const input = pages.has(name) ? from.getInput(name, addr) : "";
                if (sheet.getInput(name, addr) !== input) sheet.setInput(name, addr, input);
                const format = pages.has(name) ? from.explicitFormat(name, addr) : {};
                sheet.setFormat(name, addr, format);
            }
        }
    });
    sheet.updateFeatures(() => from.features());
}
