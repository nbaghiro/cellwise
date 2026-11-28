// Grid state that needs no DOM, so exercises and content can import it from @cellwise/grid/model.
import type { CellValue } from "@cellwise/engine";

export interface CellAddress {
    row: number;
    col: number;
}

export type GridValues = ReadonlyMap<string, CellValue>;
