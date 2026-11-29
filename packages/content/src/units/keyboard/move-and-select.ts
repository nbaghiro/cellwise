import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "Move and select",
    task: "Press each shortcut when its card comes up. The ones you miss come back a few cards later.",
    concept:
        "[[jumpDown]] stops at the last filled cell below, however long the table is. Add Shift, as in [[selectToEdgeDown]], and the same move selects every cell it passes.",
    items: ["jump", "home", "end", "edge", "region", "page"],
    layout: "split",
});

export default defineExercise({
    slug: "move-and-select",
    title: "Move and select",
    description: "Jump to the edges of your data and select it without the mouse.",
    level: "starter",
    minutes: 5,
    icon: "move",
    access: "free",
    format: "drill",
    steps: [drill],
});
