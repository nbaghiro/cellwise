// A concept card: the idea, then a small live example to play with. Nothing is checked.
import { iconParts } from "@cellwise/brand";
import type { CellInput, ExerciseSheet, Os } from "@cellwise/exercises";
import { createSheet, shortcutLabel } from "@cellwise/exercises";
import concept from "@cellwise/exercises/formats/concept";
import { columnName } from "@cellwise/grid/model";
import type { Grid } from "@cellwise/grid";
import { shiftFormula } from "@cellwise/engine";
import { createMemo, createSignal, For, Index, Match, onCleanup, Show, Switch } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { FormulaText } from "../learn/formula";
import "../learn/learn.css";
import { Rich } from "../rich";
import { SheetView } from "../sheet-view";

const FORMS = ["G1", "$G$1", "G$1", "$G1"] as const;
const NOTES = [
    "Moves both ways when copied",
    "Locked: always G1",
    "Row locked, column moves",
    "Column locked, row moves",
];

/** One reference copied across a 4 by 4 block, showing where each copy reads. F4 cycles it. */
function Refs(props: { os: Os }) {
    const [form, setForm] = createSignal(0);
    let bar: HTMLDivElement | undefined;
    const cycle = () => {
        setForm((f) => (f + 1) % FORMS.length);
        bar?.focus();
    };
    const lockCol = () => form() === 1 || form() === 3;
    const lockRow = () => form() === 1 || form() === 2;
    const ref = (dr: number, dc: number) =>
        `${lockCol() ? "G" : columnName(6 + dc)}${String(lockRow() ? 1 : 1 + dr)}`;
    return (
        <div class="lf-ill">
            <div class="lf-ill-h">
                Click the reference, or press <kbd>{shortcutLabel("cycleRef", props.os)}</kbd> while
                this panel has focus.
            </div>
            <div
                class="lf-refbar"
                tabindex="0"
                ref={(el) => (bar = el)}
                aria-label="Formula with one reference"
                onKeyDown={(e) => {
                    const mac = props.os === "mac" && e.metaKey && e.key.toLowerCase() === "t";
                    if (e.key === "F4" || mac) {
                        e.preventDefault();
                        cycle();
                    }
                }}
            >
                =D2*
                <button type="button" class="lf-reftok" onClick={cycle}>
                    {FORMS[form()]}
                </button>
                <span class="lf-muted">{NOTES[form()]}</span>
            </div>
            <div class="lf-muted">
                Where each copy reads when the formula is copied from the top-left cell across and
                down:
            </div>
            <table class="lf-refgrid">
                <tbody>
                    <Index each={[0, 1, 2, 3]}>
                        {(dr) => (
                            <tr>
                                <Index each={[0, 1, 2, 3]}>
                                    {(dc) => (
                                        <td
                                            classList={{
                                                same: ref(dr(), dc()) === "G1",
                                                src: dr() === 0 && dc() === 0,
                                            }}
                                        >
                                            {ref(dr(), dc())}
                                        </td>
                                    )}
                                </Index>
                            </tr>
                        )}
                    </Index>
                </tbody>
            </table>
            <div class="lf-cycle">
                <For each={FORMS}>
                    {(f, i) => (
                        <>
                            <Show when={i() > 0}>
                                <span aria-hidden="true">→</span>
                            </Show>
                            <span classList={{ on: i() === form() }}>{f}</span>
                        </>
                    )}
                </For>
            </div>
        </div>
    );
}

const PRECEDENCE = ["=A1+B1*C1", "=(A1+B1)*C1"];

/** Toggle brackets and watch the value change. */
function Precedence() {
    const [pick, setPick] = createSignal(0);
    const sheet = createSheet({ cells: { A1: 4, B1: 3, C1: 2 } });
    const value = createMemo(() => {
        sheet.setInput(sheet.firstSheet, "D1", PRECEDENCE[pick()] ?? "");
        return sheet.display(sheet.firstSheet, "D1");
    });
    return (
        <div class="lf-ill">
            <div class="lf-ill-h">
                A1 is 4, B1 is 3 and C1 is 2. Brackets change which part Excel works out first.
            </div>
            <div class="lf-row">
                <For each={PRECEDENCE}>
                    {(f, i) => (
                        <button
                            type="button"
                            class="lf-pill lf-mono"
                            aria-pressed={i() === pick()}
                            onClick={() => setPick(i())}
                        >
                            {f}
                        </button>
                    )}
                </For>
            </div>
            <div class="lf-big">
                <span data-testid={FMT.concept.formula}>
                    <FormulaText formula={PRECEDENCE[pick()] ?? ""} />
                </span>{" "}
                <span class="lf-muted">=</span> <b data-testid={FMT.concept.value}>{value()}</b>
            </div>
            <div class="lf-muted" data-testid={FMT.concept.note}>
                {pick()
                    ? "The brackets add first: 4 + 3 is 7, then 7 × 2 is 14."
                    : "Multiplication goes first: 3 × 2 is 6, then 4 + 6 is 10."}
            </div>
        </div>
    );
}

const PRICE_ROWS: readonly (readonly [string, string, number])[] = [
    ["P-101", "Notebook", 4.5],
    ["P-102", "Pens", 1.2],
    ["P-103", "Stapler", 8],
    ["P-104", "Folders", 2.75],
    ["P-105", "Tape", 3.1],
];
const MISSING = "P-999";

/** Pick a key: the lookup column, the match and the return column light up. */
function Lookup() {
    const cells: Record<string, CellInput> = { A1: "SKU", B1: "Item", C1: "Price" };
    PRICE_ROWS.forEach(([sku, item, price], i) => {
        const r = String(i + 2);
        cells[`A${r}`] = sku;
        cells[`B${r}`] = item;
        cells[`C${r}`] = price;
    });
    const sheet = createSheet({ cells, formats: { E1: { number: "currency" } } });
    const [key, setKey] = createSignal("P-103");
    const formula = () => `=XLOOKUP("${key()}", A2:A6, C2:C6)`;
    const result = createMemo(() => {
        sheet.setInput(sheet.firstSheet, "E1", formula());
        return sheet.display(sheet.firstSheet, "E1");
    });
    const hit = () => PRICE_ROWS.findIndex(([sku]) => sku === key());
    return (
        <div class="lf-ill">
            <div class="lf-ill-h">
                Choose a SKU. XLOOKUP finds it in the first range and returns the value from the
                same row of the second.
            </div>
            <div class="lf-row">
                <For each={[...PRICE_ROWS.map(([sku]) => sku), MISSING]}>
                    {(sku) => (
                        <button
                            type="button"
                            class="lf-pill"
                            aria-pressed={sku === key()}
                            onClick={() => setKey(sku)}
                        >
                            {sku}
                        </button>
                    )}
                </For>
            </div>
            <table class="lf-look">
                <tbody>
                    <tr>
                        <td class="h">SKU</td>
                        <td class="h">Item</td>
                        <td class="h">Price</td>
                    </tr>
                    <For each={PRICE_ROWS}>
                        {([sku, item, price], i) => (
                            <tr classList={{ hit: i() === hit() }}>
                                <td class="lk">{sku}</td>
                                <td>{item}</td>
                                <td class="rt">${price.toFixed(2)}</td>
                            </tr>
                        )}
                    </For>
                </tbody>
            </table>
            <div class="lf-lookf">
                <FormulaText formula={formula()} />
            </div>
            <div class="lf-row">
                <Show
                    when={hit() >= 0}
                    fallback={
                        <>
                            <span class="lf-chip bad">{result()}</span>
                            <span class="lf-muted">
                                No row has {key()}. Add a fourth argument to say what to show
                                instead.
                            </span>
                        </>
                    }
                >
                    <span class="lf-chip good">{result()}</span>
                    <span class="lf-muted">
                        Row {hit() + 2} matched, so the price comes from C{hit() + 2}.
                    </span>
                </Show>
            </div>
        </div>
    );
}

const FILL_SHEET = {
    rows: 5,
    cols: 4,
    cells: {
        A1: "Item",
        B1: "Price",
        C1: "Qty",
        D1: "Subtotal",
        A2: "Notebook",
        B2: 4.5,
        C2: 12,
        D2: "=B2*C2",
        A3: "Pens",
        B3: 1.2,
        C3: 40,
        A4: "Stapler",
        B4: 8,
        C4: 3,
        A5: "Tape",
        B5: 3.1,
        C5: 15,
    },
    formats: Object.fromEntries(
        ["B", "D"].flatMap((c) =>
            [2, 3, 4, 5].map((r) => [`${c}${String(r)}`, { number: "currency" as const }]),
        ),
    ),
    widths: { A: 100 },
    headers: ["A1:D1"],
    start: "D2",
};

/** Fill down with a visible stagger, with a switch to show formulas. */
function Fill(props: { os: Os }) {
    const [sheet, setSheet] = createSignal<ExerciseSheet>(createSheet(FILL_SHEET));
    const [formulas, setFormulas] = createSignal(false);
    let grid: Grid | null = null;
    const timers: number[] = [];
    onCleanup(() => {
        for (const t of timers) clearTimeout(t);
    });
    const fill = () => {
        const s = sheet();
        [3, 4, 5].forEach((row, k) => {
            timers.push(
                window.setTimeout(
                    () => {
                        s.setInput(
                            s.firstSheet,
                            `D${String(row)}`,
                            shiftFormula("=B2*C2", row - 2, 0),
                        );
                        grid?.flash(`D${String(row)}`);
                    },
                    160 * (k + 1),
                ),
            );
        });
    };
    return (
        <div class="lf-ill">
            <div class="lf-ill-h">
                D2 multiplies price by quantity. Fill it down and watch the references move.
            </div>
            <Show when={sheet()} keyed>
                {(s) => (
                    <SheetView
                        sheet={s}
                        os={props.os}
                        readOnly
                        onReady={(g) => {
                            grid = g;
                            g.setShowFormulas(formulas());
                        }}
                    />
                )}
            </Show>
            <div class="lf-row">
                <button type="button" class="lf-btn primary" onClick={fill}>
                    <Svg parts={iconParts("arrow-down-to-line")} />
                    Fill D2 down to D5
                </button>
                <button
                    type="button"
                    class="lf-btn"
                    aria-pressed={formulas()}
                    onClick={() => {
                        setFormulas(!formulas());
                        grid?.setShowFormulas(formulas());
                    }}
                >
                    <Svg parts={iconParts("sigma")} />
                    Show formulas
                </button>
                <button
                    type="button"
                    class="lf-btn"
                    onClick={() => {
                        for (const t of timers.splice(0)) clearTimeout(t);
                        setSheet(createSheet(FILL_SHEET));
                    }}
                >
                    <Svg parts={iconParts("rotate-ccw")} />
                    Reset
                </button>
            </div>
            <div class="lf-muted">
                In the grid you can also select D2:D5 and press{" "}
                <kbd>{shortcutLabel("fillDown", props.os)}</kbd>.
            </div>
        </div>
    );
}

interface LinkState {
    readonly label: string;
    readonly formula: string;
    readonly value: string;
    readonly good: boolean;
    readonly note: string;
}

const LINK_STATES: readonly LinkState[] = [
    {
        label: "Both open",
        formula: "='[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        good: true,
        note: "The link reads B4 on the Q1 sheet of the other workbook and updates as that cell changes.",
    },
    {
        label: "Source closed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        good: true,
        note: "Excel adds the folder to the formula and shows the value saved with the link until it can read the file again.",
    },
    {
        label: "Rows added while closed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$9,850.00",
        good: false,
        note: "Someone inserted a row above B4 while this workbook was closed. The link still reads B4, which now holds a different line, and nothing warns you.",
    },
    {
        label: "Source renamed",
        formula: "='C:\\Finance\\[Budget 2026.xlsx]Q1'!$B$4",
        value: "$12,400.00",
        good: false,
        note: "Excel can't find the file. It keeps the last saved value and warns when this workbook opens. Change Source in Data > Workbook Links points the link at the new name.",
    },
];

/** One external link through the things that happen to the workbook it reads. */
function Links() {
    const [pick, setPick] = createSignal(0);
    const state = () => LINK_STATES[pick()] ?? LINK_STATES[0];
    return (
        <div class="lf-ill">
            <div class="lf-ill-h">
                Report.xlsx reads the Q1 total from Budget 2026.xlsx. Pick what happens to the
                budget file.
            </div>
            <div class="lf-row">
                <For each={LINK_STATES}>
                    {(s, i) => (
                        <button
                            type="button"
                            class="lf-pill"
                            aria-pressed={i() === pick()}
                            onClick={() => setPick(i())}
                        >
                            {s.label}
                        </button>
                    )}
                </For>
            </div>
            <div class="lf-big lf-mono" data-testid={FMT.concept.formula}>
                {state()?.formula}
            </div>
            <div class="lf-row">
                <span
                    classList={{ "lf-chip": true, good: state()?.good, bad: !state()?.good }}
                    data-testid={FMT.concept.value}
                    data-state={state()?.good ? "ok" : "bad"}
                >
                    {state()?.value}
                </span>
                <span class="lf-muted" data-testid={FMT.concept.note}>
                    {state()?.note}
                </span>
            </div>
        </div>
    );
}

export default function ConceptView(props: FormatViewProps) {
    const step = () => (concept.is(props.step) ? props.step : null);
    return (
        <Show when={step()} keyed>
            {(s) => (
                <div class="lf-concept" data-testid={FMT.concept.root}>
                    <p class="lf-idea">
                        <Rich text={s.idea} os={props.os} />
                    </p>
                    <div data-testid={FMT.concept.example}>
                        <Switch>
                            <Match when={s.illus === "refs"}>
                                <Refs os={props.os} />
                            </Match>
                            <Match when={s.illus === "precedence"}>
                                <Precedence />
                            </Match>
                            <Match when={s.illus === "lookup"}>
                                <Lookup />
                            </Match>
                            <Match when={s.illus === "fill"}>
                                <Fill os={props.os} />
                            </Match>
                            <Match when={s.illus === "links"}>
                                <Links />
                            </Match>
                        </Switch>
                    </div>
                </div>
            )}
        </Show>
    );
}
