import type { RunStep, RunTask } from "@cellwise/exercises/formats/run";
import type { SheetSpec } from "@cellwise/exercises";
import { defineExercise } from "../../schema";

/** A club's member list as it came in: blank teams, a typo and a test row left at the bottom. */
const MEMBERS: SheetSpec = {
    rows: 11,
    cols: 3,
    cells: {
        A1: "Name",
        B1: "Team",
        C1: "Fee",
        A2: "Amira Haddad",
        B2: "North",
        C2: 45,
        A3: "Ben Ortiz",
        C3: 45,
        A4: "Carla Ruiz",
        C4: 30,
        A5: "Dev Patel",
        B5: "South",
        C5: 45,
        A6: "Erin Wlash",
        C6: 30,
        A7: "Femi Adeyemi",
        C7: 45,
        A8: "Gus Lindqvist",
        B8: "West",
        C8: 45,
        A9: "Hana Mori",
        C9: 30,
        A10: "Test entry",
        B10: "x",
        C10: 0,
    },
    widths: { A: 140, B: 90, C: 80 },
    start: "A1",
};

const TASKS: readonly RunTask[] = [
    {
        task: "Bold the headers in `A1:C1`.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "A1:C1", bold: true }] },
        keys: "Shift+→ twice from `A1`, then [[bold]]",
        pace: 3,
    },
    {
        task: "Fill North down to `B4`.",
        goal: { kind: "checks", checks: [{ kind: "value", cells: "B3:B4", expect: "North" }] },
        keys: "Select `B2:B4`, then [[fillDown]]",
        pace: 3.5,
    },
    {
        task: "Fill South down to `B7`.",
        goal: { kind: "checks", checks: [{ kind: "value", cells: "B6:B7", expect: "South" }] },
        keys: "Select `B5:B7`, then [[fillDown]]",
        pace: 3,
    },
    {
        task: "Fill West down to `B9`.",
        goal: { kind: "checks", checks: [{ kind: "value", cells: "B9", expect: "West" }] },
        keys: "Select `B8:B9`, then [[fillDown]]",
        pace: 2.5,
    },
    {
        task: "Fix the spelling of Walsh in `A6`.",
        goal: { kind: "checks", checks: [{ kind: "value", cells: "A6", expect: "Erin Walsh" }] },
        keys: "[[edit]], fix the name, then Enter",
        pace: 5,
    },
    {
        task: "Clear the test entry in row 10.",
        goal: { kind: "checks", checks: [{ kind: "value", cells: "A10:C10", expect: null }] },
        keys: "Select `A10:C10`, then Delete",
        pace: 3,
    },
    {
        task: "Format the fees in `C2:C9` as currency.",
        goal: { kind: "checks", checks: [{ kind: "format", cells: "C2:C9", number: "currency" }] },
        keys: "Select `C2:C9`, then [[currency]]",
        pace: 3,
    },
];

const run: RunStep = {
    format: "run",
    title: "Clean a list",
    task: "Tidy the member list with the keyboard. The timer starts on your first key.",
    concept:
        "Each task ticks off as soon as the sheet matches, and the next one shows. Restart the run to try for a faster time.",
    tasks: TASKS,
    record: "keyboard/run-clean-a-list",
    sheet: MEMBERS,
    start: "A1",
    layout: "split",
    // Every task's end state, so the run can also be checked without the timer.
    checks: TASKS.flatMap((t) => (t.goal.kind === "checks" ? t.goal.checks : [])),
    solution: [
        { do: "select", range: "A1:C1" },
        { do: "keys", shortcut: "bold" },
        { do: "select", range: "B2:B4" },
        { do: "keys", shortcut: "fillDown" },
        { do: "select", range: "B5:B7" },
        { do: "keys", shortcut: "fillDown" },
        { do: "select", range: "B8:B9" },
        { do: "keys", shortcut: "fillDown" },
        { do: "enter", cell: "A6", text: "Erin Walsh" },
        { do: "select", range: "A10:C10" },
        { do: "press", key: "Delete" },
        { do: "select", range: "C2:C9" },
        { do: "keys", shortcut: "currency" },
    ],
};

export default defineExercise({
    slug: "run-clean-a-list",
    title: "Run: Clean a list",
    description: "A timed run that tidies a member list with the keyboard.",
    level: "stretch",
    minutes: 6,
    icon: "eraser",
    access: "pro",
    format: "run",
    steps: [run],
});
