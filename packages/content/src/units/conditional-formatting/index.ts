// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import aRuleThatReadsAnInput from "./a-rule-that-reads-an-input";
import caseStockLevels from "./case-stock-levels";
import colourScalesAndDataBars from "./colour-scales-and-data-bars";
import conditionalFormatting from "./conditional-formatting";
import duplicatesAndDates from "./duplicates-and-dates";
import formulaBasedRules from "./formula-based-rules";
import iconSets from "./icon-sets";
import managingRules from "./managing-rules";
import topAndBottomRules from "./top-and-bottom-rules";

export const exercises: readonly ExerciseEntry[] = [
    conditionalFormatting,
    topAndBottomRules,
    colourScalesAndDataBars,
    iconSets,
    duplicatesAndDates,
    formulaBasedRules,
    aRuleThatReadsAnInput,
    managingRules,
    caseStockLevels,
];
