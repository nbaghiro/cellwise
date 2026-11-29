// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import autofillAndSeries from "./autofill-and-series";
import caseShelterIntake from "./case-shelter-intake";
import cellsAndRanges from "./cells-and-ranges";
import datesAreNumbers from "./dates-are-numbers";
import enteringData from "./entering-data";
import findAndReplace from "./find-and-replace";
import flashFill from "./flash-fill";
import freezePanesAndViews from "./freeze-panes-and-views";
import goToSpecial from "./go-to-special";
import pasteSpecial from "./paste-special";
import rowsColumnsSheets from "./rows-columns-sheets";

export const exercises: readonly ExerciseEntry[] = [
    cellsAndRanges,
    enteringData,
    datesAreNumbers,
    autofillAndSeries,
    flashFill,
    pasteSpecial,
    findAndReplace,
    goToSpecial,
    rowsColumnsSheets,
    freezePanesAndViews,
    caseShelterIntake,
];
