import type { RunStep, RunTask } from "@cellwise/exercises/formats/run";
import type { CellInput, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const LAST = 25;
const last = String(LAST);

/** A stock list of 24 items over A1:E25, with the first Value formula in E2. */
const STOCK: SheetSpec = (() => {
    const items = ["Mugs", "Plates", "Bowls", "Cups", "Jugs", "Trays"];
    const kinds = ["Kitchen", "Dining", "Bar"];
    const cells: Record<string, CellInput> = {
        A1: "Item",
        B1: "Category",
        C1: "Qty",
        D1: "Cost",
        E1: "Value",
    };
    const formats: Record<string, { number: "currency" }> = {};
    for (let r = 2; r <= LAST; r++) {
        const row = String(r);
        cells[`A${row}`] = `${items[r % 6] ?? "Mugs"} ${String(Math.floor(r / 6) + 1)}`;
        cells[`B${row}`] = kinds[r % 3] ?? "Kitchen";
        cells[`C${row}`] = 6 + ((r * 29) % 70);
        cells[`D${row}`] = [3.5, 4.25, 6, 8.75][r % 4] ?? 3.5;
        formats[`D${row}`] = { number: "currency" };
    }
    cells["E2"] = "=C2*D2";
    return {
        cells,
        formats,
        rows: LAST,
        cols: 5,
        widths: { A: 100, B: 90, C: 60, D: 70, E: 100 },
        locked: [`A1:D${last}`, "E1"],
        headers: ["A1:E1"],
        start: "A1",
    };
})();

const TASKS: readonly RunTask[] = [
    {
        task: "Jump to the last item in the list.",
        goal: { kind: "active", cell: `A${last}` },
        keys: "[[jumpDown]]",
        pace: 2,
    },
    {
        task: "Jump to the right-hand edge of the data.",
        goal: { kind: "active", cell: `D${last}` },
        keys: "[[jumpRight]]",
        pace: 2,
    },
    { task: "Go back to `A1`.", goal: { kind: "active", cell: "A1" }, keys: "[[home]]", pace: 2.5 },
    {
        task: `Select the Value column from \`E2\` to \`E${last}\`.`,
        goal: { kind: "selection", range: `E2:E${last}` },
        keys: `Type \`E2:E${last}\` in the Name Box and press Enter`,
        pace: 4,
    },
    {
        task: "Fill the Value formula down.",
        goal: {
            kind: "checks",
            checks: [
                {
                    kind: "value",
                    cells: `E2:E${last}`,
                    expect: { formula: "=C2*D2" },
                    formula: true,
                },
            ],
        },
        keys: "[[fillDown]]",
        pace: 1.8,
    },
    {
        task: "Show the values as currency.",
        goal: {
            kind: "checks",
            checks: [{ kind: "format", cells: `E2:E${last}`, number: "currency" }],
        },
        keys: "[[currency]]",
        pace: 2.5,
    },
    {
        task: "Select the whole table.",
        goal: { kind: "selection", range: `A1:E${last}` },
        keys: "[[selectRegion]]",
        pace: 3,
    },
    {
        task: "Bold the header row.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "A1:E1", bold: true }] },
        keys: "[[home]], then [[selectRow]], then [[bold]]",
        pace: 4,
    },
];

const run: RunStep = {
    format: "run",
    title: "Eight tasks",
    task: "Do each task with the keyboard. The timer starts on your first key.",
    tasks: TASKS,
    record: "grid-basics/grid-run",
    layout: "split",
    solution: [
        { do: "keys", shortcut: "jumpDown" },
        { do: "keys", shortcut: "jumpRight" },
        { do: "keys", shortcut: "home" },
        { do: "click", testid: "grid-name-box" },
        { do: "type", text: `E2:E${last}` },
        { do: "press", key: "Enter" },
        { do: "keys", shortcut: "fillDown" },
        { do: "keys", shortcut: "currency" },
        { do: "keys", shortcut: "selectRegion" },
        { do: "keys", shortcut: "home" },
        { do: "keys", shortcut: "selectRow" },
        { do: "keys", shortcut: "bold" },
    ],
};

export default defineExercise({
    slug: "grid-run",
    title: "Grid run",
    description: "Eight sheet tasks against the clock on a 24-row table.",
    level: "stretch",
    minutes: 5,
    icon: "timer",
    access: "free",
    format: "run",
    sheet: STOCK,
    steps: [run],
});
