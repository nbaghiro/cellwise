// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import addASeries from "./add-a-series";
import caseMonthlySalesPack from "./case-monthly-sales-pack";
import chartElements from "./chart-elements";
import choosingAChart from "./choosing-a-chart";
import columnAndBar from "./column-and-bar";
import comboAndSecondaryAxis from "./combo-and-secondary-axis";
import dynamicCharts from "./dynamic-charts";
import lineCharts from "./line-charts";
import pieUsedCarefully from "./pie-used-carefully";
import scatter from "./scatter";
import sparklines from "./sparklines";
import stylesLayoutsAndAltText from "./styles-layouts-and-alt-text";
import switchRowsAndColumns from "./switch-rows-and-columns";

export const exercises: readonly ExerciseEntry[] = [
    choosingAChart,
    columnAndBar,
    lineCharts,
    pieUsedCarefully,
    chartElements,
    switchRowsAndColumns,
    addASeries,
    stylesLayoutsAndAltText,
    comboAndSecondaryAxis,
    scatter,
    sparklines,
    dynamicCharts,
    caseMonthlySalesPack,
];
