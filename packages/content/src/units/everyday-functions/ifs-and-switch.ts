import type { AssembleStep } from "@cellwise/exercises/formats/assemble";
import type { PredictStep } from "@cellwise/exercises/formats/predict";
import { defineExercise } from "../../schema";

/** Clicks each token of a formula in order, as a person would. */
const tap = (tokens: readonly string[]) =>
    tokens.map((value) => ({
        do: "click" as const,
        testid: "fmt-assemble-token",
        attr: "data-value",
        value,
    }));

const GRADE_TOKENS = [
    "IFS(",
    "B2>=80",
    ", ",
    '"A"',
    ", ",
    "B2>=70",
    ", ",
    '"B"',
    ", ",
    "TRUE",
    ", ",
    '"C"',
    ")",
];

const grades: AssembleStep = {
    format: "assemble",
    title: "Grade bands",
    task: "Build a formula for `C2` that shows **A** for 80 or more, **B** for 70 or more and **C** for anything lower.",
    concept:
        "**IFS** takes pairs: a test, then what to show when it's TRUE. It returns the first match, so put the highest band first. `TRUE` as the last test catches everything else.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Student", B1: "Score", C1: "Grade", A2: "Ana", B2: 74 },
        headers: ["A1:C1"],
        locked: ["A1:C1", "A2:B2"],
        start: "C2",
    },
    target: "C2",
    tokens: GRADE_TOKENS,
    extra: ["B2>=90", '"D"', "IF("],
    expect: { formula: '=IFS(B2>=80,"A",B2>=70,"B",TRUE,"C")' },
    changes: [
        {
            set: { B2: 85 },
            label: "the score changed to 85",
            tip: "IFS stops at the first TRUE test, so the 80 band has to come before the 70 band.",
        },
        { set: { B2: 52 }, label: "the score changed to 52" },
    ],
    hints: [
        "Start with IFS and the highest band.",
        "The pairs go 80 and A, then 70 and B, then TRUE and C.",
    ],
    explain: "Ana's 74 isn't 80 or more, but it is 70 or more, so IFS stops at B.",
    solution: tap(GRADE_TOKENS),
};

const REGION_TOKENS = [
    "SWITCH(",
    "B2",
    ", ",
    '"N"',
    ", ",
    '"North"',
    ", ",
    '"S"',
    ", ",
    '"South"',
    ", ",
    '"Other"',
    ")",
];

const regions: AssembleStep = {
    format: "assemble",
    title: "Codes to names",
    task: "Build a formula for `C2` that turns the code in `B2` into a name: **N** is North, **S** is South and any other code shows **Other**.",
    concept:
        "**SWITCH** compares one value with a list of matches and returns the result paired with the first one that's equal. A last value on its own is the default.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Store", B1: "Code", C1: "Region", A2: "Harbour Road", B2: "S" },
        widths: { A: 110 },
        headers: ["A1:C1"],
        locked: ["A1:C1", "A2:B2"],
        start: "C2",
    },
    target: "C2",
    tokens: REGION_TOKENS,
    extra: ['"E"', "IFS(", "B2="],
    expect: { formula: '=SWITCH(B2,"N","North","S","South","Other")' },
    changes: [
        { set: { B2: "N" }, label: "the code changed to N" },
        {
            set: { B2: "W" },
            label: "the code changed to W",
            tip: "The default goes last, on its own.",
        },
    ],
    hints: [
        "SWITCH starts with the value to compare: `B2`.",
        "Then each code with its name, and Other on its own at the end.",
    ],
    explain: "SWITCH names `B2` once, where IFS would repeat `B2=` in every test.",
    solution: tap(REGION_TOKENS),
};

const noMatch: PredictStep = {
    format: "predict",
    title: "When nothing matches",
    task: "This version of the grade formula has no `TRUE` pair at the end.",
    sheet: {
        rows: 3,
        cols: 3,
        cells: { A1: "Student", B1: "Score", C1: "Grade", A2: "Ben", B2: 55 },
        headers: ["A1:C1"],
        start: "C2",
    },
    question: '`C2` will hold `=IFS(B2>=80,"A",B2>=70,"B")`. Ben scored 55. What does it show?',
    options: ["C", "#N/A", "FALSE", "0"],
    answer: 1,
    reveal: [["C2", '=IFS(B2>=80,"A",B2>=70,"B")']],
    explain:
        "When no test is TRUE, IFS returns #N/A. A last pair with `TRUE` as the test gives it a default.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "ifs-and-switch",
    title: "IFS and SWITCH",
    description: "Many outcomes without nesting.",
    level: "core",
    minutes: 6,
    icon: "list-tree",
    access: "pro",
    format: "assemble",
    steps: [grades, regions, noMatch],
});
