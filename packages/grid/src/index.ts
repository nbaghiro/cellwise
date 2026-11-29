// The spreadsheet component: rendering, selection and Excel keys on the DOM, with no framework.
// Styles come from @cellwise/grid/grid.css; formulas come through a WorkbookPort.
export { Grid } from "./grid";
export type { CellDecor, CellMark, GridEvent, GridOptions } from "./grid";
export { detectOs, keyLabel } from "./keys";
export type { KeyboardOs } from "./keys";
export { GRID } from "./testids";
export type * from "./model";
