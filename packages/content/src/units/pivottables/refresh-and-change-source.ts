import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const stale: ChoiceStep = {
    format: "choice",
    title: "The total didn't move",
    cols: 1,
    task: "You correct a Harbour sale in the source from 120 units to 210. The PivotTable beside it still shows the old total.",
    question: "Why?",
    options: [
        {
            label: "Calculation is set to manual",
            why: "Manual calculation holds back formulas. A PivotTable doesn't recalculate even when calculation is automatic.",
        },
        {
            label: "A PivotTable keeps a copy of the source and only reads it again when refreshed",
            why: "It works from a saved copy of the data, called the cache, until you refresh.",
        },
        {
            label: "The PivotTable is on another sheet",
            why: "Where it sits makes no difference. It would be just as stale next to the source.",
        },
    ],
    answer: 1,
    explain:
        "Right-click the PivotTable and choose Refresh, or use Data, then Refresh All for every PivotTable in the workbook. Refresh after every change to the source.",
    hints: ["Formulas update on their own. PivotTables don't."],
    solution: [{ do: "press", key: "2" }],
};

const newRows: ChoiceStep = {
    format: "choice",
    title: "New rows are missing",
    cols: 1,
    task: "July's sales go in below the source, in rows 98 to 113. You refresh, but July doesn't appear. The source is a plain range, `A1:F97`.",
    question: "What's the lasting fix?",
    options: [
        {
            label: "Refresh again",
            why: "Refresh reads `A1:F97` again, which still stops above July.",
        },
        {
            label: "Change Data Source to `A1:F113`",
            why: "That brings July in, but August will be missing in the same way next month.",
        },
        {
            label: "Turn the source into a table, then point the PivotTable at the table",
            why: "A table grows as rows are added, so every refresh reads all of it.",
        },
    ],
    answer: 2,
    explain:
        "Select the source and use Insert, then Table. Then use Change Data Source and type the table's name, such as Sales. New rows join the table and the next refresh picks them up.",
    hints: ["The range is fixed. You want a source that grows."],
    solution: [{ do: "press", key: "3" }],
};

const onOpen: ChoiceStep = {
    format: "choice",
    title: "Refresh without being asked",
    cols: 1,
    task: "A colleague opens the report each Monday and forgets to refresh it, so they read last week's numbers.",
    question: "What makes sure the numbers are current when the file opens?",
    options: [
        {
            label: "PivotTable Options, then Data, then Refresh data when opening the file",
            why: "Excel refreshes that PivotTable every time the workbook opens.",
        },
        {
            label: "Save the file with calculation set to automatic",
            why: "Automatic calculation covers formulas, not PivotTables.",
        },
        {
            label: "Protect the sheet",
            why: "Protection stops edits. It doesn't refresh anything, and a protected sheet can block a refresh.",
        },
    ],
    answer: 0,
    explain:
        "The option is set per PivotTable, so turn it on for each one in the report. They still need a refresh if the source changes while the file is open.",
    hints: ["Look in the PivotTable's own options."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "refresh-and-change-source",
    title: "Refresh and change source",
    description: "Keep a PivotTable in step with its data.",
    level: "core",
    minutes: 5,
    icon: "refresh-cw",
    access: "pro",
    format: "choice",
    steps: [stale, newRows, onOpen],
});
