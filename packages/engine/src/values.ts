import type { Ast } from "./parser";

export type ErrorCode =
    "#NULL!" | "#DIV/0!" | "#VALUE!" | "#REF!" | "#NAME?" | "#NUM!" | "#N/A" | "#SPILL!" | "#CALC!";

/** An Excel error value. Instances are shared, so compare codes or identity. */
export class CellError extends Error {
    readonly code: ErrorCode;
    constructor(code: ErrorCode) {
        super(code);
        this.code = code;
    }
    override toString(): string {
        return this.code;
    }
}

export const ERR = {
    NULL: new CellError("#NULL!"),
    DIV0: new CellError("#DIV/0!"),
    VALUE: new CellError("#VALUE!"),
    REF: new CellError("#REF!"),
    NAME: new CellError("#NAME?"),
    NUM: new CellError("#NUM!"),
    NA: new CellError("#N/A"),
    SPILL: new CellError("#SPILL!"),
    CALC: new CellError("#CALC!"),
} as const;

const BY_CODE = new Map<string, CellError>(Object.values(ERR).map((e) => [e.code, e]));

export function errorFromCode(code: string): CellError | undefined {
    return BY_CODE.get(code.toUpperCase());
}

/** Excel's ERROR.TYPE numbers. */
export const ERROR_TYPE: Record<ErrorCode, number> = {
    "#NULL!": 1,
    "#DIV/0!": 2,
    "#VALUE!": 3,
    "#REF!": 4,
    "#NAME?": 5,
    "#NUM!": 6,
    "#N/A": 7,
    "#SPILL!": 9,
    "#CALC!": 14,
};

/** A cell value. `null` is an empty cell. */
export type Scalar = number | string | boolean | null | CellError;

export interface Area {
    sheet: number;
    r1: number;
    c1: number;
    r2: number;
    c2: number;
}

/** A reference to one or more rectangular areas (several for 3-D references). */
export class RefValue {
    readonly areas: readonly Area[];
    constructor(areas: readonly Area[]) {
        this.areas = areas;
    }
    get single(): Area | undefined {
        return this.areas.length === 1 ? this.areas[0] : undefined;
    }
}

export class ArrayValue {
    readonly rows: Scalar[][];
    constructor(rows: Scalar[][]) {
        this.rows = rows;
    }
    get height(): number {
        return this.rows.length;
    }
    get width(): number {
        return this.rows[0]?.length ?? 0;
    }
    get(r: number, c: number): Scalar {
        return this.rows[r]?.[c] ?? null;
    }
}

/** A LAMBDA parameter left out of a call. It reads as blank, and ISOMITTED is TRUE for it. */
export const OMITTED: unique symbol = Symbol("omitted");

export type Binding = Value | typeof OMITTED;

export type Scope = ReadonlyMap<string, Binding>;

export class LambdaValue {
    readonly params: readonly string[];
    readonly body: Ast;
    readonly scope: Scope;
    /** How many leading arguments a call must pass; the rest are optional. */
    readonly required: number;
    /** For a built-in function passed by name (`GROUPBY(A2:A9,B2:B9,SUM)`): its name. */
    readonly native: string | null;
    constructor(
        params: readonly string[],
        body: Ast,
        scope: Scope,
        required = params.length,
        native: string | null = null,
    ) {
        this.params = params;
        this.body = body;
        this.scope = scope;
        this.required = required;
        this.native = native;
    }
}

export type Value = Scalar | ArrayValue | RefValue | LambdaValue;

export const isError = (v: unknown): v is CellError => v instanceof CellError;

export function isScalar(v: Value): v is Scalar {
    return !(v instanceof ArrayValue || v instanceof RefValue || v instanceof LambdaValue);
}

export function matrix(height: number, width: number, fill: (r: number, c: number) => Scalar) {
    const rows: Scalar[][] = [];
    for (let r = 0; r < height; r++) {
        const row: Scalar[] = [];
        for (let c = 0; c < width; c++) row.push(fill(r, c));
        rows.push(row);
    }
    return new ArrayValue(rows);
}
