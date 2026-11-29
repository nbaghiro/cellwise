import type { CaseIntroStep } from "@cellwise/exercises/formats/case";
import type { CleanStep } from "@cellwise/exercises/formats/clean";
import type { ExamTaskStep } from "@cellwise/exercises/formats/exam-task";
import type { GuidedStep } from "@cellwise/exercises/formats/guided";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

const date = { number: "date" } as const;
const R = (r: number) => String(r);

/** A shelter's November intake log, grouped by species with the species named once. */
const INTAKE: SheetSpec = {
    sheets: [
        {
            name: "Intake",
            cells: {
                A1: "Animal",
                B1: "Species",
                C1: "Arrived",
                D1: "Left",
                E1: "Days in care",
                A2: "Biscuit",
                B2: "Dog",
                C2: "2026-11-03",
                D2: "2026-11-24",
                A3: "Pepper",
                C3: "2026-11-05",
                D3: "2026-11-12",
                A4: "Otis",
                C4: "2026-11-09",
                D4: "2026-11-27",
                A5: "Mochi",
                B5: "Cat",
                C5: "2026-11-02",
                D5: "2026-11-20",
                A6: "Luna",
                C6: "2026-11-11",
                D6: "2026-11-19",
                A7: "Sable",
                C7: "2026-11-14",
                D7: "2026-11-28",
            },
            formats: Object.fromEntries(
                ["C", "D"].flatMap((c) => [2, 3, 4, 5, 6, 7, 8].map((r) => [c + R(r), date])),
            ),
        },
    ],
    rows: 10,
    cols: 5,
    widths: { A: 100, B: 90, C: 110, D: 110, E: 110 },
    locked: ["A1:E1", "A2:A7", "B2", "B5", "C2:D7"],
    headers: ["A1:E1"],
    start: "B3",
};

const intro: CaseIntroStep = {
    format: "case",
    title: "Shelter intake",
    where: "Intake!A1",
    minutes: 15,
    text: "An animal shelter keeps its intake log in a spreadsheet, and the volunteer who kept it has moved on. Tidy the log, add today's arrival, work out how long each animal stayed and clean up the name tags from the adoption site. Hints are off, but feedback still names the cell. There's no pass mark: finish and the badge is yours.",
    rules: [
        ["15 minutes", "The clock is a guide. You can still finish after it runs out"],
        ["No hints", "Feedback still names the cell"],
        ["Any method", "Only the result is checked"],
        ["No pass mark", "Finishing earns the badge"],
    ],
    mix: [
        ["Guided build", "footprints"],
        ["Exam task", "clipboard-check"],
        ["Clean the data", "eraser"],
    ],
    layout: "center",
};

const BLOCKS = [
    ["B3:B4", "=B2", "Dog"],
    ["B6:B7", "=B5", "Cat"],
] as const;

const species: GuidedStep = {
    format: "guided",
    title: "Fill in the species",
    task: "Column `B` names each species once, with blanks below it. Fill every blank in `B2:B7` from the cell above, so each row can be counted and filtered.",
    start: "B3",
    cells: ["B3", "B4", "B6", "B7"],
    checks: BLOCKS.map(([cells, formula, kind]) => ({
        kind: "value" as const,
        cells,
        expect: { formula },
        formula: true,
        changes: [
            {
                set: { [formula.slice(1)]: `${kind}s` },
                label: `${formula.slice(1)} changed to ${kind}s`,
            },
        ],
        messages: {
            empty: {
                lead: "{cell} is still blank.",
                detail: "Each blank should read the cell above it.",
            },
            typed: {
                lead: "{cell} holds typed text.",
                detail: "Use a formula that reads the cell above, as Go To Special and [[fillSelection]] would write.",
            },
        },
    })),
    pass: { lead: "Three dogs and three cats, every row labelled." },
    solution: [
        { do: "enter", cell: "B3", text: "=B2" },
        { do: "enter", cell: "B4", text: "=B3" },
        { do: "enter", cell: "B6", text: "=B5" },
        { do: "enter", cell: "B7", text: "=B6" },
    ],
};

const arrival: GuidedStep = {
    format: "guided",
    title: "Log today's arrival",
    task: "A cat called **Juniper** arrived today, 24 November 2026. Add her in row 8: name, species and arrival date.",
    sheet: "keep",
    start: "A8",
    cells: ["A8", "B8", "C8"],
    checks: [
        {
            kind: "value",
            cells: "A8:B8",
            expect: ["Juniper", "Cat"],
            messages: {
                empty: {
                    lead: "{cell} is still empty.",
                    detail: "Row 8 needs Juniper's name and species.",
                },
                wrong: { lead: "{cell} shows {value}.", detail: "It should read {expected}." },
            },
        },
        {
            kind: "value",
            cells: "C8",
            expect: 46350,
            messages: {
                empty: { lead: "{cell} is still empty.", detail: "Type Juniper's arrival date." },
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "It should be 24 Nov 2026. Type it as 11/24/2026 so Excel stores it as a date.",
                },
            },
        },
    ],
    pass: { lead: "Juniper is on the log." },
    solution: [
        { do: "enter", cell: "A8", text: "Juniper" },
        { do: "enter", cell: "B8", text: "Cat" },
        { do: "enter", cell: "C8", text: "11/24/2026" },
    ],
};

const days: GuidedStep = {
    format: "guided",
    title: "Days in care",
    task: "In `E2:E7`, work out how many days each animal stayed, from the date it arrived to the date it left.",
    sheet: "keep",
    start: "E2",
    cells: ["E2", "E3", "E4", "E5", "E6", "E7"],
    checks: [
        {
            kind: "value",
            cells: "E2:E7",
            expect: { formula: "=D2-C2" },
            formula: true,
            changes: [
                { set: { D3: "2026-11-15" }, label: "Pepper's leaving date changed to 15 Nov" },
            ],
            messages: {
                wrong: {
                    lead: "{cell} shows {value}.",
                    detail: "Subtract the arrival date from the date the animal left. The answer is {expected}.",
                },
            },
        },
    ],
    pass: { lead: "Biscuit stayed longest, 21 days." },
    solution: [
        { do: "enter", cell: "E2", text: "=D2-C2" },
        { do: "select", range: "E2:E7" },
        { do: "keys", shortcut: "fillDown" },
    ],
};

const freeze: ExamTaskStep = {
    format: "exam-task",
    title: "Keep the headers in view",
    objective: "1.4 Customize options and views",
    task: "The log will grow all year. Freeze the top row so the headers stay in view.",
    tabs: ["View", "Home"],
    sheet: "keep",
    start: "A2",
    checks: [
        {
            kind: "freeze",
            rows: 1,
            cols: 0,
            messages: {
                mismatch: {
                    lead: "The top row isn't frozen.",
                    detail: "Open the View tab and choose Freeze top row.",
                },
            },
        },
    ],
    pass: { lead: "Row 1 stays in view." },
    solution: [{ do: "click", testid: "ribbon-action", attr: "data-value", value: "freeze" }],
};

const RAW = ["BISCUIT (dog)", "pepper (dog)", "OTIS (dog)", "mochi (cat)", "Luna (CAT)"];
const TAGS = ["Biscuit", "Pepper", "Otis", "Mochi", "Luna"];

const tags: CleanStep = {
    format: "clean",
    title: "Clean the name tags",
    task: "The adoption site exported names with odd capitals and the species in brackets. Put each plain name in column `B`, with a capital first letter only.",
    sheet: {
        rows: 7,
        cols: 2,
        cells: {
            A1: "From the site",
            B1: "Name tag",
            ...Object.fromEntries(RAW.map((n, i) => [`A${R(i + 2)}`, n])),
        },
        widths: { A: 160, B: 140 },
        locked: ["A1:A6", "B1"],
        headers: ["A1:B1"],
        start: "B2",
    },
    source: "A",
    column: "B",
    expected: TAGS,
    problems: "random capitals and the species in brackets",
    formula: '=PROPER(TEXTBEFORE(A2," ("))',
    checks: [{ kind: "value", cells: "B2:B6", expect: TAGS }],
    cells: ["B2", "B3", "B4", "B5", "B6"],
    pass: { lead: "Five tags ready to print." },
    solution: [
        { do: "enter", cell: "B2", text: "Biscuit" },
        { do: "keys", shortcut: "flashFill" },
    ],
};

export default defineExercise({
    slug: "case-shelter-intake",
    title: "Case: Shelter intake",
    description: "A timed case on a real intake sheet.",
    level: "stretch",
    minutes: 15,
    icon: "house",
    access: "free",
    format: "case",
    sheet: INTAKE,
    steps: [intro, species, arrival, days, freeze, tags],
});
