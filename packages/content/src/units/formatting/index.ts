// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import alignmentAndWrap from "./alignment-and-wrap";
import bordersAndStyles from "./borders-and-styles";
import caseGymRoster from "./case-gym-roster";
import cellStyles from "./cell-styles";
import customFormats from "./custom-formats";
import dateAndTimeFormats from "./date-and-time-formats";
import formatPainterAndClear from "./format-painter-and-clear";
import mergeOrCentreAcross from "./merge-or-centre-across";
import numberFormats from "./number-formats";
import rowHeightAndColumnWidth from "./row-height-and-column-width";

export const exercises: readonly ExerciseEntry[] = [
    numberFormats,
    customFormats,
    dateAndTimeFormats,
    alignmentAndWrap,
    mergeOrCentreAcross,
    bordersAndStyles,
    cellStyles,
    formatPainterAndClear,
    rowHeightAndColumnWidth,
    caseGymRoster,
];
