// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import caseCafeBooks from "./case-cafe-books";
import catchingErrors from "./catching-errors";
import comparingValues from "./comparing-values";
import fillDown from "./fill-down";
import fixTheBudget from "./fix-the-budget";
import joiningText from "./joining-text";
import lockItWithDollar from "./lock-it-with-dollar";
import mixedReferences from "./mixed-references";
import namedRanges from "./named-ranges";
import orderOfOperations from "./order-of-operations";
import otherSheets from "./other-sheets";
import otherWorkbooks from "./other-workbooks";
import readingErrors from "./reading-errors";
import threeDReferences from "./three-d-references";

export const exercises: readonly ExerciseEntry[] = [
    orderOfOperations,
    joiningText,
    comparingValues,
    fillDown,
    lockItWithDollar,
    mixedReferences,
    readingErrors,
    catchingErrors,
    otherSheets,
    threeDReferences,
    otherWorkbooks,
    namedRanges,
    fixTheBudget,
    caseCafeBooks,
];
