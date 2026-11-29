// Declarative checks. An exercise step lists the checks that decide a pass; each one is plain data,
// so content can be validated, exported and re-run on the server. Every check returns either a pass
// or the first thing wrong, with a message the player shows as it is.
import type { NumberFormat } from "@cellwise/grid/model";
import type {
    ChartType,
    CompareOperator,
    ConditionalType,
    PageSetup,
    ValidationType,
} from "../core/features";
import type { ExerciseSheet } from "../core/sheet";
import type { Message } from "../core/text";
import type { Scalar } from "../core/values";

/** What a cell should hold: a value, or a formula computed in the same sheet ("=B2*C2"). */
export type Expected = Scalar | { readonly formula: string };

/** Inputs changed to see whether answers follow the data. */
export interface InputChange {
    /** New inputs by reference, such as { B2: 7 } or { "Prices!C3": 5 }. */
    readonly set: Readonly<Record<string, Scalar>>;
    /** How the message names the change: "the price in B2 changed to $7.00". */
    readonly label: string;
    /** Extra advice when the answer doesn't follow this change. */
    readonly tip?: string;
}

/** Why a check failed. Messages can be overridden per reason. */
export type FailureReason =
    | "empty"
    | "typed"
    | "error"
    | "wrong"
    | "stale"
    | "function"
    | "avoid"
    | "reference"
    | "constant"
    | "banned"
    | "format"
    | "missing"
    | "mismatch"
    | "order"
    | "rows"
    | "hidden"
    | "unused"
    | "live";

/**
 * Messages by reason. Placeholders: {cell}, {value}, {expected}, {first}, {label}, {tip},
 * {name}, {fn}, {ref}, {number}, {range}, plus the check's own where noted.
 */
export type Messages = Partial<Readonly<Record<FailureReason, Message>>>;

interface CheckBase {
    readonly messages?: Messages;
}

/** Cells hold the expected values, and keep doing so when inputs change. */
export interface ValueCheck extends CheckBase {
    readonly kind: "value";
    /** A cell or range; a formula in `expect` is written for its first cell and filled. */
    readonly cells: string;
    /** One expectation for every cell, or one per cell in reading order. */
    readonly expect: Expected | readonly Expected[];
    /** Typed constants fail: the cells must hold formulas. */
    readonly formula?: boolean;
    /** Formulas fail: the cells must hold values, as Paste Values leaves them. */
    readonly constant?: boolean;
    readonly tolerance?: number;
    readonly ignoreCase?: boolean;
    /** Re-run with these inputs; the expectation must be a formula for these to mean anything. */
    readonly changes?: readonly InputChange[];
}

/** How a reference must be written. "row" locks the row (G$1); "column" locks the column ($G1). */
export type RefStyle = "absolute" | "relative" | "row" | "column" | "any";

export interface RefRule {
    /** The cell or range as seen from the check's first cell, without $, such as "G1" or "B2:B9". */
    readonly ref: string;
    readonly style: RefStyle;
}

/** The formulas in some cells are written a certain way. */
export interface FormulaCheck extends CheckBase {
    readonly kind: "formula";
    readonly cells: string;
    /** Every one of these functions appears. */
    readonly functions?: readonly string[];
    /** At least one of these functions appears. */
    readonly anyOf?: readonly string[];
    /** None of these functions appear. */
    readonly avoid?: readonly string[];
    /** References that must appear, written in the given style. */
    readonly refs?: readonly RefRule[];
    /** No numbers typed into the formula (true), or none of these. */
    readonly noNumbers?: boolean | readonly number[];
    /** Patterns the formula text must not match, each with its own message. */
    readonly banned?: readonly {
        readonly pattern: string;
        readonly flags?: string;
        readonly message: Message;
    }[];
    /** At least one operator or function: the cell isn't just "=B2". */
    readonly calculates?: boolean;
}

export interface FormatCheck extends CheckBase {
    readonly kind: "format";
    readonly cells: string;
    readonly number?: NumberFormat;
    /** A custom format code, such as "[h]:mm"; any format that shows the value the same way passes. */
    readonly code?: string;
    readonly bold?: boolean;
}

export interface ValidationCheck extends CheckBase {
    readonly kind: "validation";
    readonly cells: string;
    readonly type: ValidationType;
    /** The list's items in any order; a rule reading cells is compared on their values. */
    readonly values?: readonly string[];
    readonly operator?: CompareOperator;
    readonly min?: number | string;
    readonly max?: number | string;
    readonly style?: "stop" | "warning" | "information";
}

export interface SortKey {
    readonly column: string;
    readonly order: "asc" | "desc";
}

/** The rows of a range are in this order, whichever way they were sorted. */
export interface SortCheck extends CheckBase {
    readonly kind: "sort";
    readonly range: string;
    /** The first row holds headers. True unless false. */
    readonly header?: boolean;
    readonly keys: readonly SortKey[];
}

export interface FilterCheck extends CheckBase {
    readonly kind: "filter";
    /** The filtered range including headers; any filter on the sheet when left out. */
    readonly range?: string;
    readonly column: string;
    readonly values?: readonly string[];
    readonly condition?: { readonly operator: CompareOperator; readonly value: number | string };
}

/** A range holds these rows, such as what is left after removing duplicates. */
export interface RowsCheck extends CheckBase {
    readonly kind: "rows";
    readonly range: string;
    readonly expect: readonly (readonly Scalar[])[];
    /** "exact" keeps the order; "any" accepts the rows in any order. */
    readonly order?: "exact" | "any";
    readonly ignoreCase?: boolean;
}

export interface NameCheck extends CheckBase {
    readonly kind: "name";
    readonly name: string;
    /** Compared without $ signs, quotes or case, such as "Sheet1!G1". */
    readonly refersTo?: string;
    /** The sheet the name is scoped to; workbook scope when left out. */
    readonly scope?: string;
    /** Cells whose formulas must use the name. */
    readonly usedIn?: string;
}

export interface ProtectionCheck extends CheckBase {
    readonly kind: "protection";
    readonly sheet?: string;
    readonly on?: boolean;
    /** Cells that must stay editable. */
    readonly unlocked?: string;
    /** Cells that must be locked. */
    readonly locked?: string;
    readonly password?: boolean;
}

export interface PageSetupCheck extends CheckBase {
    readonly kind: "pageSetup";
    readonly sheet?: string;
    readonly setup: PageSetup;
}

export interface TableCheck extends CheckBase {
    readonly kind: "table";
    readonly name?: string;
    readonly range?: string;
    readonly sheet?: string;
}

export interface ConditionalCheck extends CheckBase {
    readonly kind: "conditional";
    readonly cells: string;
    readonly type: ConditionalType;
    readonly operator?: string;
    /** Thresholds compared as written; a reference such as "=$H$1" is compared without $. */
    readonly values?: readonly (number | string)[];
    readonly count?: number;
    readonly formula?: string;
}

export interface FreezeCheck extends CheckBase {
    readonly kind: "freeze";
    readonly sheet?: string;
    readonly rows: number;
    readonly cols: number;
}

export interface ChartCheck extends CheckBase {
    readonly kind: "chart";
    readonly sheet?: string;
    readonly type?: ChartType | readonly ChartType[];
    readonly range?: string;
}

export type Check =
    | ValueCheck
    | FormulaCheck
    | FormatCheck
    | ValidationCheck
    | SortCheck
    | FilterCheck
    | RowsCheck
    | NameCheck
    | ProtectionCheck
    | PageSetupCheck
    | TableCheck
    | ConditionalCheck
    | FreezeCheck
    | ChartCheck;

export type CheckKind = Check["kind"];

export interface CheckContext {
    readonly sheet: ExerciseSheet;
    /** The sheet as the step started, for checks that compare with it (sort keeps every row). */
    readonly initial?: ExerciseSheet;
}

export interface CheckFailure {
    readonly kind: CheckKind;
    readonly reason: FailureReason;
    readonly message: Message;
    /** Cells to mark wrong, as "Sheet1!B2" or "B2" on the first sheet. */
    readonly cells: readonly string[];
}

export type CheckResult =
    | { readonly ok: true; readonly cells: readonly string[] }
    | ({ readonly ok: false } & CheckFailure);
