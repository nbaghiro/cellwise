// The formula engine: parsing, evaluation, functions and errors. No DOM and no Node.
export {
    colIndex,
    colName,
    formatAddress,
    formatRange,
    parseAddress,
    parseRange,
    quoteSheet,
    type CellAddress,
    type RangeAddress,
} from "./address";
export { compareScalars, numberToText, parseNumberText } from "./coerce";
export { parseDateText, serialFromYmd, ymdFromSerial } from "./dates";
export { formatValue } from "./format";
export {
    cycleRef,
    editFormulaForStructure,
    editSpan,
    formulaRefs,
    moveFormulaRefs,
    normalizeFormula,
    removeSheetFromFormula,
    renameSheetInFormula,
    shiftFormula,
    type BlockMove,
    type FormulaRef,
    type StructuralEdit,
} from "./formula-text";
export { parse, ParseError, tokenize, type Ast, type Token } from "./parser";
export { CellError, ERR, errorFromCode, type ErrorCode, type Scalar } from "./values";
export {
    Workbook,
    type AutoFormat,
    type CellInfo,
    type CellRef,
    type ChangeEvent,
    type NameInfo,
    type RawInput,
    type WorkbookOptions,
} from "./workbook";

/** A cell's value as the playground typed it. */
export type CellValue = number | string | boolean | null;
