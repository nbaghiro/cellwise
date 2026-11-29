// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import calculatedFields from "./calculated-fields";
import caseCoffeeChain from "./case-coffee-chain";
import getpivotdata from "./getpivotdata";
import groupingDates from "./grouping-dates";
import layoutAndTotals from "./layout-and-totals";
import pivotcharts from "./pivotcharts";
import refreshAndChangeSource from "./refresh-and-change-source";
import rowsColumnsValues from "./rows-columns-values";
import showDetails from "./show-details";
import showValuesAs from "./show-values-as";
import slicersAndTimelines from "./slicers-and-timelines";
import sortAndFilterAPivot from "./sort-and-filter-a-pivot";
import summariseValuesBy from "./summarise-values-by";
import yourFirstPivottable from "./your-first-pivottable";

export const exercises: readonly ExerciseEntry[] = [];

/**
 * The unit in order, kept out of the catalogue until check:content can replay it: the pivot and
 * chart formats need a replay for their solutions, and the engine needs GETPIVOTDATA.
 */
export const waiting: readonly ExerciseEntry[] = [
    yourFirstPivottable,
    rowsColumnsValues,
    summariseValuesBy,
    sortAndFilterAPivot,
    groupingDates,
    showValuesAs,
    calculatedFields,
    layoutAndTotals,
    refreshAndChangeSource,
    showDetails,
    slicersAndTimelines,
    getpivotdata,
    pivotcharts,
    caseCoffeeChain,
];
