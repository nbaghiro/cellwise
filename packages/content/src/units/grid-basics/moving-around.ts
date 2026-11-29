import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = {
    format: "drill",
    title: "Jump to the edges",
    task: "Press each shortcut when its card comes up. The ones you miss come back.",
    concept:
        "[[jumpDown]] jumps to the last filled cell below, so a column of 5,000 rows takes one key press. The same modifier with the other arrows jumps up, left and right. [[home]] goes back to `A1`, and [[end]] goes to the last cell the sheet uses.",
    keys: [
        ["Jump down", "[[jumpDown]]"],
        ["Jump up", "[[jumpUp]]"],
        ["Jump right", "[[jumpRight]]"],
        ["Jump left", "[[jumpLeft]]"],
        ["Go to A1", "[[home]]"],
        ["Go to the last used cell", "[[end]]"],
    ],
    items: ["jump", "up", "edgeRight", "edgeLeft", "home", "last"],
    layout: "split",
    solution: [
        { do: "keys", shortcut: "jumpUp" },
        { do: "keys", shortcut: "jumpRight" },
        { do: "keys", shortcut: "jumpLeft" },
        { do: "keys", shortcut: "end" },
        { do: "keys", shortcut: "home" },
        { do: "keys", shortcut: "jumpDown" },
    ],
};

export default defineExercise({
    slug: "moving-around",
    title: "Moving around",
    description: "Jump to the edges of your data with the keyboard.",
    level: "starter",
    minutes: 4,
    icon: "move",
    access: "free",
    format: "drill",
    steps: [drill],
});
