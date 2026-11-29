// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import andOrNot from "./and-or-not";
import averageifsMaxifsMinifs from "./averageifs-maxifs-minifs";
import caseBakeryOrders from "./case-bakery-orders";
import countaAndCountblank from "./counta-and-countblank";
import countifs from "./countifs";
import ifFunction from "./if";
import ifsAndSwitch from "./ifs-and-switch";
import minMaxLarge from "./min-max-large";
import rounding from "./rounding";
import subtotalAndAggregate from "./subtotal-and-aggregate";
import sumAverageCount from "./sum-average-count";
import sumifs from "./sumifs";
import sumproduct from "./sumproduct";
import wildcardsAndDateCriteria from "./wildcards-and-date-criteria";

export const exercises: readonly ExerciseEntry[] = [
    sumAverageCount,
    countaAndCountblank,
    minMaxLarge,
    rounding,
    ifFunction,
    andOrNot,
    ifsAndSwitch,
    sumifs,
    countifs,
    averageifsMaxifsMinifs,
    wildcardsAndDateCriteria,
    sumproduct,
    subtotalAndAggregate,
    caseBakeryOrders,
];
