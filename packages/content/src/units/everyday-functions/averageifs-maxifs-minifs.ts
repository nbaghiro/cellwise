import type { ChallengeStep } from "@cellwise/exercises/formats/challenge";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const SOLVED = {
    lead: "Solved, and it holds up with changed inputs.",
    detail: "Compare your formula with the other solutions below.",
};

/** A day of deliveries by zone, in minutes. */
const DELIVERIES: SheetSpec = {
    rows: 11,
    cols: 8,
    cells: {
        A1: "Driver",
        B1: "Zone",
        C1: "Minutes",
        A2: "Ana",
        B2: "City",
        C2: 32,
        A3: "Ben",
        B3: "Rural",
        C3: 58,
        A4: "Chloe",
        B4: "City",
        C4: 27,
        A5: "Dev",
        B5: "City",
        C5: 41,
        A6: "Elif",
        B6: "Rural",
        C6: 66,
        A7: "Femi",
        B7: "Rural",
        C7: 49,
        A8: "Gus",
        B8: "City",
        C8: 35,
        A9: "Hana",
        B9: "Rural",
        C9: 72,
        A10: "Ivan",
        B10: "City",
        C10: 29,
        A11: "Jo",
        B11: "Rural",
        C11: 54,
        E1: "Zone",
        F1: "Average",
        G1: "Fastest",
        H1: "Slowest",
        E2: "City",
        E3: "Rural",
    },
    widths: { F: 90, G: 90, H: 90 },
    locked: ["A1:C11", "E1:H1", "E2:E3"],
    headers: ["A1:C1", "E1:H1"],
    start: "F2",
};

const average: ChallengeStep = {
    format: "challenge",
    title: "Average by zone",
    task: "Fill `F2:F3` with the average delivery time for each zone. Read the zone from column E.",
    concept:
        "**AVERAGEIFS** works like SUMIFS: the range to average first, then pairs of a range and a condition.",
    start: "F2",
    cells: ["F2", "F3"],
    hints: [
        "Average the minutes where the zone matches `E2`.",
        "Lock the ranges so they stay put when you fill down: `$C$2:$C$11` and `$B$2:$B$11`.",
        "`=AVERAGEIFS($C$2:$C$11,$B$2:$B$11,E2)` in `F2`, filled down to `F3`.",
    ],
    checks: [
        {
            kind: "value",
            cells: "F2:F3",
            expect: { formula: "=AVERAGEIFS($C$2:$C$11,$B$2:$B$11,E2)" },
            formula: true,
            tolerance: 0.000001,
            changes: [
                { set: { C4: 20 }, label: "Chloe's delivery changed to 20 minutes" },
                { set: { B5: "Rural" }, label: "Dev's delivery moved to the Rural zone" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}. If `F2` is right, lock the ranges with `$` before filling down.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        "=AVERAGEIFS($C$2:$C$11,$B$2:$B$11,E2)",
        "=AVERAGEIF($B$2:$B$11,E2,$C$2:$C$11)",
        "=SUMIFS($C$2:$C$11,$B$2:$B$11,E2)/COUNTIFS($B$2:$B$11,E2)",
    ],
    solution: [
        { do: "enter", cell: "F2", text: "=AVERAGEIFS($C$2:$C$11,$B$2:$B$11,E2)" },
        { do: "select", range: "F2:F3" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const range: ChallengeStep = {
    format: "challenge",
    title: "Fastest and slowest",
    task: "Fill `G2:G3` with the fastest delivery in each zone and `H2:H3` with the slowest.",
    concept:
        "**MINIFS** and **MAXIFS** take the same arguments as AVERAGEIFS and return the smallest or largest matching value.",
    sheet: "keep",
    start: "G2",
    cells: ["G2", "G3", "H2", "H3"],
    hints: [
        "The fastest delivery is the smallest number of minutes.",
        "Use MINIFS in column G and MAXIFS in column H, with the same ranges as in column F.",
        "`=MINIFS($C$2:$C$11,$B$2:$B$11,E2)` in `G2` and `=MAXIFS($C$2:$C$11,$B$2:$B$11,E2)` in `H2`, each filled down.",
    ],
    checks: [
        {
            kind: "value",
            cells: "G2:G3",
            expect: { formula: "=MINIFS($C$2:$C$11,$B$2:$B$11,E2)" },
            formula: true,
            changes: [{ set: { C10: 22 }, label: "Ivan's delivery changed to 22 minutes" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, the smallest number of minutes in that zone.",
                },
            },
        },
        {
            kind: "value",
            cells: "H2:H3",
            expect: { formula: "=MAXIFS($C$2:$C$11,$B$2:$B$11,E2)" },
            formula: true,
            changes: [{ set: { C6: 80 }, label: "Elif's delivery changed to 80 minutes" }],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be {expected}, the largest number of minutes in that zone.",
                },
            },
        },
    ],
    pass: SOLVED,
    solutions: [
        "=MINIFS($C$2:$C$11,$B$2:$B$11,E2)",
        "=MAXIFS($C$2:$C$11,$B$2:$B$11,E2)",
        "=MIN(IF($B$2:$B$11=E2,$C$2:$C$11))",
    ],
    solution: [
        { do: "enter", cell: "G2", text: "=MINIFS($C$2:$C$11,$B$2:$B$11,E2)" },
        { do: "enter", cell: "H2", text: "=MAXIFS($C$2:$C$11,$B$2:$B$11,E2)" },
        { do: "select", range: "G2:H3" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

export default defineExercise({
    slug: "averageifs-maxifs-minifs",
    title: "AVERAGEIFS, MAXIFS, MINIFS",
    description: "Average, lowest and highest by group.",
    level: "core",
    minutes: 7,
    icon: "gauge",
    access: "pro",
    format: "challenge",
    sheet: DELIVERIES,
    steps: [average, range],
});
