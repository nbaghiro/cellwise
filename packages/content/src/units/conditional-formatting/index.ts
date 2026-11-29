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

/**
 * The whole unit. Each exercise adds rules through the Format tab, which check:content can't play
 * until the rule buttons and their replay exist, so the catalogue lists none of them yet.
 */
export const written: readonly ExerciseEntry[] = [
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

export const exercises: readonly ExerciseEntry[] = [];
