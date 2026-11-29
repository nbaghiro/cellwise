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
import gridRun from "./grid-run";
import movingAround from "./moving-around";
import pasteSpecial from "./paste-special";
import rowsColumnsSheets from "./rows-columns-sheets";
import selectingFast from "./selecting-fast";

export const exercises: readonly ExerciseEntry[] = [
    cellsAndRanges,
    movingAround,
    selectingFast,
    enteringData,
    datesAreNumbers,
    autofillAndSeries,
    flashFill,
    pasteSpecial,
    findAndReplace,
    goToSpecial,
    rowsColumnsSheets,
    freezePanesAndViews,
    gridRun,
    caseShelterIntake,
];
