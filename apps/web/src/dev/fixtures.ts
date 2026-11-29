// Named sheets for the grid harness. The e2e journeys rely on the cells described in each comment.
import type { WorkbookPort } from "@cellwise/grid/model";
import { EngineWorkbook } from "@cellwise/grid/model";
import type { MemoryWorkbookInit } from "@cellwise/grid/model";

export interface Fixture {
    readonly workbook: MemoryWorkbookInit;
    readonly locked?: readonly string[];
    readonly headers?: readonly string[];
    readonly widths?: Readonly<Record<string, number>>;
    /** Mounts the small ribbon over an exercise sheet, for conditional formatting journeys. */
    readonly ribbon?: boolean;
}

const ORDERS: [string, string, number, number][] = [
    ["North", "Avery", 120, 4.5],
    ["South", "Blake", 85, 12.25],
    ["East", "Casey", 64, 7.8],
    ["West", "Devon", 150, 3.2],
    ["North", "Ellis", 42, 18],
    ["South", "Avery", 96, 5.75],
    ["East", "Blake", 73, 9.4],
    ["West", "Casey", 58, 14.5],
    ["North", "Devon", 110, 6.1],
];

function ordersCells(): Record<string, string> {
    const cells: Record<string, string> = {
        A1: "Region",
        B1: "Rep",
        C1: "Units",
        D1: "Price",
        E1: "Revenue",
    };
    ORDERS.forEach(([region, rep, units, price], i) => {
        const r = String(i + 2);
        cells[`A${r}`] = region;
        cells[`B${r}`] = rep;
        cells[`C${r}`] = String(units);
        cells[`D${r}`] = String(price);
        cells[`E${r}`] = `=C${r}*D${r}`;
    });
    return cells;
}

const revenueFormats = Object.fromEntries(
    ORDERS.map((_, i) => [`E${String(i + 2)}`, { number: "currency" as const }]),
);

/** 20 Nov 2026 as an Excel serial number. */
const LAUNCH_DATE = "46346";

export const FIXTURES: Record<string, Fixture> = {
    // Orders: headers in A1:E1, nine rows of text in A:B, numbers in C:D and =C*D in E. The name
    // Units covers C2:C10.
    orders: {
        workbook: {
            sheets: [{ name: "Sheet1", cells: ordersCells(), formats: revenueFormats }],
            names: { Units: "C2:C10" },
        },
        headers: ["A1:E1"],
        widths: { A: 96, B: 96 },
    },
    // Orders again, with the ribbon above an exercise sheet, so the range can become a table.
    tables: {
        workbook: {
            sheets: [{ name: "Sheet1", cells: ordersCells(), formats: revenueFormats }],
        },
        widths: { A: 96, B: 96 },
        ribbon: true,
    },
    // Budget: categories with a budget, the amount spent and the difference.
    budget: {
        workbook: {
            sheets: [
                {
                    name: "Budget",
                    cells: {
                        A1: "Category",
                        B1: "Budget",
                        C1: "Spent",
                        D1: "Left",
                        A2: "Rent",
                        B2: "1800",
                        C2: "1800",
                        D2: "=B2-C2",
                        A3: "Food",
                        B3: "650",
                        C3: "512.4",
                        D3: "=B3-C3",
                        A4: "Travel",
                        B4: "300",
                        C4: "345",
                        D4: "=B4-C4",
                        A5: "Total",
                        B5: "=SUM(B2:B4)",
                        C5: "=SUM(C2:C4)",
                        D5: "=SUM(D2:D4)",
                    },
                    formats: Object.fromEntries(
                        ["B", "C", "D"].flatMap((col) =>
                            [2, 3, 4, 5].map((r) => [
                                `${col}${String(r)}`,
                                { number: "currency" as const },
                            ]),
                        ),
                    ),
                },
            ],
        },
        headers: ["A1:D1"],
    },
    blank: { workbook: { sheets: [{ name: "Sheet1" }] } },
    // Blank, with the ribbon's Format tab for highlight rules, colour scales and data bars.
    rules: { workbook: { sheets: [{ name: "Sheet1" }] }, ribbon: true },
    // Locked: the headers in A1:E1 and the labels in A2:A6 are locked, and so is C4, which holds
    // 100. B2:D6 around it are unlocked.
    locked: {
        workbook: {
            sheets: [
                {
                    name: "Sheet1",
                    cells: {
                        A1: "Item",
                        B1: "Q1",
                        C1: "Q2",
                        D1: "Q3",
                        E1: "Total",
                        A2: "Pens",
                        A3: "Tape",
                        A4: "Paper",
                        A5: "Clips",
                        A6: "Folders",
                        C4: "100",
                    },
                },
            ],
        },
        locked: ["A1:E1", "A2:A6", "C4"],
        headers: ["A1:E1"],
    },
    // Two sheets: Sheet1 opens first; Prices has Item and Price in A1:B1 and 4.5 in B2.
    "two-sheets": {
        workbook: {
            sheets: [
                { name: "Sheet1", cells: { A1: "Item", B1: "Qty", A2: "Pens", B2: "40" } },
                { name: "Prices", cells: { A1: "Item", B1: "Price", A2: "Pens", B2: "4.5" } },
            ],
        },
        headers: ["A1:B1", "Prices!A1:B1"],
    },
    // Spill: a spilling formula in A2 under a header.
    spill: {
        workbook: { sheets: [{ name: "Sheet1", cells: { A1: "n", A2: "=SEQUENCE(5)" } }] },
        headers: ["A1"],
    },
    // Formats: 1240 as currency in B2, 0.62 as a percentage in B3, 1234567 as an integer in B4 and
    // the date 20 Nov 2026 in B5.
    formats: {
        workbook: {
            sheets: [
                {
                    name: "Sheet1",
                    cells: {
                        A1: "Measure",
                        B1: "Value",
                        A2: "Revenue",
                        B2: "1240",
                        A3: "Margin",
                        B3: "0.62",
                        A4: "Visitors",
                        B4: "1234567",
                        A5: "Launch",
                        B5: LAUNCH_DATE,
                    },
                    formats: {
                        B2: { number: "currency" },
                        B3: { number: "percent" },
                        B4: { number: "integer" },
                        B5: { number: "date" },
                    },
                },
            ],
        },
        headers: ["A1:B1"],
        widths: { A: 110, B: 120 },
    },
};

export const FIXTURE_NAMES = Object.keys(FIXTURES);

/** The random seed the e2e suite stores, so RAND repeats across loads. */
function storedSeed(): number | undefined {
    try {
        const seed = Number(localStorage.getItem("cellwise.e2e.seed") ?? "");
        return Number.isInteger(seed) && seed > 0 ? seed : undefined;
    } catch {
        return undefined;
    }
}

/** The workbook behind a fixture, on our formula engine. TODAY reads the browser's clock. */
export function createWorkbook(fixture: Fixture): WorkbookPort {
    const seed = storedSeed();
    return new EngineWorkbook({ ...fixture.workbook, ...(seed ? { seed } : {}) });
}
