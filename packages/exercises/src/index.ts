// Exercise formats (step types) and the checks that decide when a step is done.
import type { CellValue } from "@cellwise/engine";
import type { CellAddress } from "@cellwise/grid/model";

export interface CellExpectation {
    at: CellAddress;
    value: CellValue;
}
