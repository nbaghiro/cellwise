// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import editWithoutTheMouse from "./edit-without-the-mouse";
import fillAndCopy from "./fill-and-copy";
import formattingKeys from "./formatting-keys";
import formulaKeys from "./formula-keys";
import keytips from "./keytips";
import macAndWindows from "./mac-and-windows";
import moveAndSelect from "./move-and-select";
import rowsColumnsAndSheets from "./rows-columns-and-sheets";
import runBuildASummary from "./run-build-a-summary";
import runCleanAList from "./run-clean-a-list";
import runFormatAReport from "./run-format-a-report";
import tablesAndFilters from "./tables-and-filters";

export const exercises: readonly ExerciseEntry[] = [
    moveAndSelect,
    editWithoutTheMouse,
    fillAndCopy,
    formattingKeys,
    formulaKeys,
    rowsColumnsAndSheets,
    tablesAndFilters,
    keytips,
    macAndWindows,
    runCleanAList,
    runBuildASummary,
    runFormatAReport,
];
