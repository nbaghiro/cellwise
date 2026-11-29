import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Rows and columns",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "Select a whole row or column before you insert, delete, hide or resize it, and Excel acts on the row or column without asking which way to shift the cells.",
    items: ["row", "col"],
    layout: "split",
});

export default defineExercise({
    slug: "rows-columns-and-sheets",
    title: "Rows, columns and sheets",
    description: "Select whole rows and columns without the mouse.",
    level: "core",
    minutes: 5,
    icon: "rows-3",
    access: "pro",
    format: "drill",
    steps: [drill],
});
