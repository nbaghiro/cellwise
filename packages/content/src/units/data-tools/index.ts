// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import caseMessyCrmExport from "./case-messy-crm-export";
import checkboxes from "./checkboxes";
import cleaningText from "./cleaning-text";
import consolidate from "./consolidate";
import customSortOrders from "./custom-sort-orders";
import dataValidation from "./data-validation";
import dependentDropdowns from "./dependent-dropdowns";
import filter from "./filter";
import inputMessagesAndAlerts from "./input-messages-and-alerts";
import removeDuplicates from "./remove-duplicates";
import sort from "./sort";
import subtotalsAndOutlines from "./subtotals-and-outlines";
import textToColumns from "./text-to-columns";

export const exercises: readonly ExerciseEntry[] = [
    sort,
    customSortOrders,
    filter,
    removeDuplicates,
    dataValidation,
    inputMessagesAndAlerts,
    dependentDropdowns,
    checkboxes,
    textToColumns,
    cleaningText,
    subtotalsAndOutlines,
    consolidate,
    caseMessyCrmExport,
];
