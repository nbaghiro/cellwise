// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import calculatedColumns from "./calculated-columns";
import caseVolunteerRota from "./case-volunteer-rota";
import convertToRange from "./convert-to-range";
import nameATable from "./name-a-table";
import sortAndFilterATable from "./sort-and-filter-a-table";
import structuredReferences from "./structured-references";
import tableStylesAndOptions from "./table-styles-and-options";
import tables from "./tables";
import tablesThatGrow from "./tables-that-grow";
import totalRow from "./total-row";

export const exercises: readonly ExerciseEntry[] = [
    tables,
    nameATable,
    tableStylesAndOptions,
    totalRow,
    structuredReferences,
    calculatedColumns,
    tablesThatGrow,
    sortAndFilterATable,
    convertToRange,
    caseVolunteerRota,
];
