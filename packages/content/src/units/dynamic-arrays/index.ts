// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import caseFestivalTickets from "./case-festival-tickets";
import filter from "./filter";
import groupby from "./groupby";
import pivotbyAndPercentof from "./pivotby-and-percentof";
import randarray from "./randarray";
import sequence from "./sequence";
import sortAndSortby from "./sort-and-sortby";
import spilling from "./spilling";
import takeDropAndChoosecols from "./take-drop-and-choosecols";
import theSpillRange from "./the-spill-range";
import tocolAndWraprows from "./tocol-and-wraprows";
import trimReferences from "./trim-references";
import unique from "./unique";
import vstackAndHstack from "./vstack-and-hstack";

export const exercises: readonly ExerciseEntry[] = [
    spilling,
    theSpillRange,
    filter,
    sortAndSortby,
    unique,
    sequence,
    randarray,
    vstackAndHstack,
    takeDropAndChoosecols,
    tocolAndWraprows,
    groupby,
    pivotbyAndPercentof,
    trimReferences,
    caseFestivalTickets,
];
