import { withDrillSolution } from "@cellwise/exercises/formats/drill";
import type { DrillStep } from "@cellwise/exercises/formats/drill";
import { defineExercise } from "../../schema";

const drill: DrillStep = withDrillSolution({
    format: "drill",
    title: "KeyTips",
    task: "Type each sequence when its card comes up, one key after another. The ones you miss come back a few cards later.",
    concept:
        "Press Alt and Excel for Windows shows a letter on each ribbon tab. Press the letters in turn to reach any command. You don't hold the keys down. KeyTips are a Windows feature, so on a Mac the sequences are shown for reference.",
    items: [
        "kt-borders",
        "kt-wrap",
        "kt-autofit",
        "kt-freeze-top",
        "kt-insert-rows",
        "kt-paste-values",
    ],
    max: 12,
    layout: "split",
});

export default defineExercise({
    slug: "keytips",
    title: "KeyTips",
    description: "Reach any ribbon command with Alt and a few letters, on Windows.",
    level: "core",
    minutes: 6,
    icon: "panel-top",
    access: "pro",
    format: "drill",
    steps: [drill],
});
