// Workbook state beyond values, formulas and number formats: validation, conditional formatting,
// filters, protection, page setup, frozen panes and charts. The grid and the format renderers write
// it through ExerciseSheet.updateFeatures; the checks read it. Ranges are A1 text without $, on the
// sheet each entry names.

export type ValidationType =
    "list" | "whole" | "decimal" | "date" | "time" | "textLength" | "custom";

export type CompareOperator =
    | "between"
    | "notBetween"
    | "equal"
    | "notEqual"
    | "greater"
    | "less"
    | "greaterOrEqual"
    | "lessOrEqual";

export interface ValidationRule {
    readonly sheet: string;
    readonly range: string;
    readonly type: ValidationType;
    /** Items of a list typed into the rule. */
    readonly values?: readonly string[];
    /** A list read from cells, such as "=$F$2:$F$5". */
    readonly source?: string;
    readonly operator?: CompareOperator;
    readonly min?: number | string;
    readonly max?: number | string;
    /** For a custom rule, the formula as written for the range's first cell. */
    readonly formula?: string;
    readonly allowBlank?: boolean;
    readonly error?: {
        readonly style: "stop" | "warning" | "information";
        readonly title?: string;
        readonly message?: string;
    };
    readonly input?: { readonly title?: string; readonly message?: string };
}

export type ConditionalType =
    | "cellIs"
    | "text"
    | "date"
    | "top"
    | "bottom"
    | "aboveAverage"
    | "belowAverage"
    | "duplicate"
    | "unique"
    | "colorScale"
    | "dataBar"
    | "iconSet"
    | "formula";

export interface ConditionalRule {
    readonly sheet: string;
    readonly range: string;
    readonly type: ConditionalType;
    /** For cellIs, and for text ("contains", "begins", "ends"). */
    readonly operator?: CompareOperator | "contains" | "begins" | "ends";
    /** Thresholds as typed: numbers, text, or a reference such as "=$H$1". */
    readonly values?: readonly (number | string)[];
    /** N for top and bottom rules. */
    readonly count?: number;
    readonly percent?: boolean;
    readonly formula?: string;
    readonly style?: { readonly fill?: string; readonly font?: string; readonly bold?: boolean };
    readonly stopIfTrue?: boolean;
}

export interface FilterCriteria {
    /** Values left ticked in the column's list. */
    readonly values?: readonly string[];
    readonly condition?: { readonly operator: CompareOperator; readonly value: number | string };
}

export interface FilterState {
    /** The filtered range including its header row. */
    readonly range: string;
    /** Criteria by column letter. */
    readonly columns: Readonly<Record<string, FilterCriteria>>;
}

export interface ProtectionState {
    readonly on: boolean;
    readonly password?: boolean;
    /** Ranges unlocked before protecting. Every other cell is locked, as in Excel. */
    readonly unlocked: readonly string[];
    /** What people may still do on the protected sheet, such as "sort" or "formatCells". */
    readonly allow?: readonly string[];
}

export interface PageSetup {
    readonly orientation?: "portrait" | "landscape";
    readonly paper?: "letter" | "legal" | "a4" | "a3";
    readonly printArea?: string | null;
    /** Fit to this many pages wide and tall; null leaves that direction free. */
    readonly fit?: { readonly wide: number | null; readonly tall: number | null } | null;
    readonly scale?: number;
    readonly printTitles?: { readonly rows?: string; readonly cols?: string };
    readonly margins?: "normal" | "wide" | "narrow";
    readonly gridlines?: boolean;
    readonly headings?: boolean;
    readonly centerHorizontally?: boolean;
    readonly header?: string;
    readonly footer?: string;
}

export interface FreezeState {
    readonly rows: number;
    readonly cols: number;
}

export type ChartType = "column" | "bar" | "line" | "pie" | "scatter" | "area" | "combo";

export interface ChartState {
    readonly sheet: string;
    readonly type: ChartType;
    /** The data range the chart reads, such as "A1:B13". */
    readonly range: string;
    readonly title?: string;
}

export interface SheetFeatures {
    readonly validation: readonly ValidationRule[];
    readonly conditional: readonly ConditionalRule[];
    /** By sheet name. */
    readonly filter: Readonly<Record<string, FilterState>>;
    readonly protection: Readonly<Record<string, ProtectionState>>;
    readonly pageSetup: Readonly<Record<string, PageSetup>>;
    readonly freeze: Readonly<Record<string, FreezeState>>;
    readonly charts: readonly ChartState[];
}

export const EMPTY_FEATURES: SheetFeatures = {
    validation: [],
    conditional: [],
    filter: {},
    protection: {},
    pageSetup: {},
    freeze: {},
    charts: [],
};

export function withFeatures(init: Partial<SheetFeatures> = {}): SheetFeatures {
    return { ...EMPTY_FEATURES, ...init };
}
