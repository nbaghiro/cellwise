import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Keys for filters and tables",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "Filters work from any cell inside the data: Excel finds the edges itself, the same way [[selectRegion]] does. Inside a table, [[selectColumn]] selects the column's data rather than the whole sheet column.",
    items: ["filter", "region", "col"],
    layout: "split",
});

export default defineExercise({
    slug: "tables-and-filters",
    title: "Keys for filters and tables",
    description: "Turn filters on and select table data without the mouse.",
    level: "core",
    minutes: 5,
    icon: "list-filter",
    access: "pro",
    format: "drill",
    steps: [drill],
});
