import type { FormatStep } from "@cellwise/exercises/formats/format";
import type { Message, SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";
import { addRule, column, rowsAt, rule, styleAll } from "./rules";

const date = { number: "date" } as const;
const DATES = column("C", 2, 12);

/** Name, email and how many days ago they signed up. Dates follow today, so the step never ages. */
const SIGNUPS: readonly (readonly [string, string, number])[] = [
    ["Maya Chen", "maya.chen@example.com", 2],
    ["Tom Reid", "tom.reid@example.com", 15],
    ["Sara Ali", "sara.ali@example.com", 4],
    ["Leo Park", "leo.park@example.com", 30],
    ["Maya Chen", "maya.chen@example.com", 1],
    ["Ines Ruiz", "ines.ruiz@example.com", 9],
    ["Omar Haddad", "omar.haddad@example.com", 6],
    ["Tom Reid", "tom.reid@example.com", 0],
    ["Ana Costa", "ana.costa@example.com", 21],
    ["Ben Ito", "ben.ito@example.com", 3],
    ["Kim Lee", "kim.lee@example.com", 12],
];

const LIST: SheetSpec = {
    rows: 13,
    cols: 3,
    cells: {
        A1: "Name",
        B1: "Email",
        C1: "Signed up",
        ...rowsAt(
            SIGNUPS.map(([name, email, ago]) => [
                name,
                email,
                ago ? `=TODAY()-${String(ago)}` : "=TODAY()",
            ]),
        ),
    },
    formats: Object.fromEntries(DATES.map((a) => [a, date])),
    widths: { A: 110, B: 190, C: 100 },
    headers: ["A1:C1"],
    start: "B2",
};

const DUPES_DONE: Message = {
    lead: "Maya and Tom signed up twice.",
    detail: "Both copies of each email are highlighted, so you can choose which one to keep.",
};

const duplicates: FormatStep = {
    format: "format",
    title: "Find repeat sign-ups",
    task: "Highlight the emails in `B2:B12` that appear more than once.",
    concept:
        "Duplicate values colours every copy of a repeated value, the first one included. It compares the whole cell and ignores case.",
    sheet: LIST,
    start: "B2",
    compare: "B2:B12",
    target: {},
    targetRules: [rule({ range: "B2:B12", type: "duplicate" })],
    checks: [
        {
            kind: "conditional",
            cells: "B2:B12",
            type: "duplicate",
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't Duplicate values.",
                    detail: "Select {range} and use Duplicate values on the Format tab.",
                },
            },
        },
    ],
    done: DUPES_DONE,
    pass: DUPES_DONE,
    solution: addRule("B2:B12", "duplicate"),
};

const RECENT_DONE: Message = {
    lead: "Six people signed up in the last 7 days.",
    detail: "Tomorrow the rule checks again, and the oldest of them drops out on its own.",
};

const recent: FormatStep = {
    format: "format",
    title: "This week's sign-ups",
    task: "Highlight the dates in `C2:C12` that fall in the last 7 days.",
    concept:
        "A date occurring compares each date with today, so the highlight moves every day without you touching the rule. The last 7 days include today.",
    sheet: "keep",
    start: "C2",
    compare: "C2:C12",
    target: styleAll(DATES, date),
    targetRules: [rule({ range: "C2:C12", type: "date", values: ["last7Days"] })],
    checks: [
        {
            kind: "conditional",
            cells: "C2:C12",
            type: "date",
            values: ["last7Days"],
            messages: {
                mismatch: {
                    lead: "The rule on {range} isn't the one asked for.",
                    detail: "It should be A date occurring, set to the last 7 days.",
                },
            },
        },
    ],
    done: RECENT_DONE,
    pass: RECENT_DONE,
    solution: addRule("C2:C12", "date", "Last 7 days"),
};

export default defineExercise({
    slug: "duplicates-and-dates",
    title: "Duplicates and dates",
    description: "Spot repeated entries and recent dates.",
    level: "core",
    minutes: 6,
    icon: "copy-check",
    access: "pro",
    format: "format",
    steps: [duplicates, recent],
});
