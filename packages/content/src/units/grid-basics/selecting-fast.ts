import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = {
    format: "drill",
    title: "Select without dragging",
    task: "Press each shortcut when its card comes up. The ones you miss come back.",
    concept:
        "Dragging across a long table is slow and easy to overshoot. [[selectRegion]] selects the whole block of data around the active cell, [[selectRow]] and [[selectColumn]] take its row or column, and [[selectToEdgeDown]] extends the selection to the last filled cell below.",
    keys: [
        ["Select the current region", "[[selectRegion]]"],
        ["Select the whole row", "[[selectRow]]"],
        ["Select the whole column", "[[selectColumn]]"],
        ["Extend to the last filled cell below", "[[selectToEdgeDown]]"],
    ],
    items: ["region", "row", "column", "toEdge"],
    layout: "split",
    solution: [
        { do: "keys", shortcut: "selectToEdgeDown" },
        { do: "keys", shortcut: "selectRow" },
        { do: "keys", shortcut: "selectColumn" },
        { do: "keys", shortcut: "selectRegion" },
        { do: "keys", shortcut: "selectToEdgeDown" },
        { do: "keys", shortcut: "selectRow" },
        { do: "keys", shortcut: "selectColumn" },
        { do: "keys", shortcut: "selectRegion" },
    ],
};

export default defineExercise({
    slug: "selecting-fast",
    title: "Selecting fast",
    description: "Select a whole table, row or column without dragging.",
    level: "starter",
    minutes: 4,
    icon: "square-dashed",
    access: "free",
    format: "drill",
    steps: [drill],
});
