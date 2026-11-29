// Pivot it: the field list, the four areas and a live PivotTable, then the answer it shows. Fields
// are dragged into an area, placed with R, C, V or F, or ticked.
import { iconParts } from "@cellwise/brand";
import pivot, {
    EMPTY_LAYOUT,
    isNumeric,
    judgePivot,
    pivotTable,
    place,
    tickZone,
    zoneOf,
} from "@cellwise/exercises/formats/pivot";
import type { PivotLayout, PivotStep, PivotZone } from "@cellwise/exercises/formats/pivot";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import { Svg } from "../../ui/svg";
import type { FormatViewProps } from "../format-view";
import { Rich } from "../rich";
import "./hands.css";

const ZONES: readonly (readonly [PivotZone, string])[] = [
    ["filter", "Filters"],
    ["cols", "Columns"],
    ["rows", "Rows"],
    ["vals", "Values"],
];

const KEYS: Readonly<Record<string, PivotZone>> = { r: "rows", c: "cols", v: "vals", f: "filter" };

function PivotStage(props: FormatViewProps & { step: PivotStep }) {
    const { step, session } = untrack(() => ({ ...props }));
    const [layout, setLayout] = createSignal<PivotLayout>(EMPTY_LAYOUT);
    const [filters, setFilters] = createSignal<Readonly<Record<string, string>>>({});
    const [answer, setAnswer] = createSignal<string | null>(null);
    const [over, setOver] = createSignal<PivotZone | null>(null);
    let root: HTMLDivElement | undefined;

    const table = createMemo(() => pivotTable(step, layout(), filters()));
    const money = () => table()?.value === "Revenue";
    const show = (v: number) => `${money() ? "$" : ""}${v.toLocaleString("en-US")}`;

    const move = (field: string, zone: PivotZone | null) => setLayout(place(layout(), field, zone));

    const unbind = session.bind({
        check: () => {
            const verdict = judgePivot(step, layout(), filters(), answer());
            if (verdict.ok) session.pass(verdict.message);
            else session.fail(verdict.message);
        },
    });
    onCleanup(unbind);

    const values = (field: string) => [...new Set(step.source.map((r) => String(r[field])))];

    const Chip = (chip: { field: string; zone?: PivotZone }) => (
        <span
            class="pivot-field"
            classList={{ num: isNumeric(step, chip.field) }}
            draggable="true"
            tabindex="0"
            data-testid={FMT.pivot.field}
            data-field={chip.field}
            onDragStart={(e) => e.dataTransfer?.setData("text/plain", chip.field)}
            onClick={(e) => {
                // A chip in the field list sits inside its checkbox's label: a click focuses it
                // for R, C, V or F rather than ticking the field.
                if (chip.zone) return;
                e.preventDefault();
                e.currentTarget.focus();
            }}
            onKeyDown={(e) => {
                const zone = KEYS[e.key.toLowerCase()];
                if (!zone || e.metaKey || e.ctrlKey || e.altKey) return;
                e.preventDefault();
                move(chip.field, zone);
                root?.querySelector<HTMLElement>(
                    `[data-zone="${zone}"] [data-field="${chip.field}"]`,
                )?.focus();
            }}
        >
            <Svg parts={iconParts(isNumeric(step, chip.field) ? "sigma" : "list")} />
            {chip.zone === "vals" ? `Sum of ${chip.field}` : chip.field}
            <Show when={chip.zone}>
                <button
                    type="button"
                    aria-label={`Remove ${chip.field}`}
                    onClick={() => move(chip.field, null)}
                >
                    <Svg parts={iconParts("x")} />
                </button>
            </Show>
        </span>
    );

    return (
        <div class="pivot" data-testid={FMT.pivot.root} ref={(el) => (root = el)}>
            <section class="pivot-fields" data-testid={FMT.pivot.fields}>
                <div class="hands-cap">Fields</div>
                <For each={step.fields}>
                    {(field) => (
                        <label class="pivot-fl" classList={{ used: !!zoneOf(layout(), field) }}>
                            <input
                                type="checkbox"
                                data-testid={FMT.pivot.fieldCheck}
                                data-field={field}
                                checked={!!zoneOf(layout(), field)}
                                onChange={(e) =>
                                    move(
                                        field,
                                        e.currentTarget.checked
                                            ? tickZone(step, layout(), field)
                                            : null,
                                    )
                                }
                            />
                            <Chip field={field} />
                        </label>
                    )}
                </For>
                <p class="hands-tip">
                    Drag a field into an area, or focus it and press R, C, V or F.
                </p>
                <p class="hands-tip">
                    {step.source.length} rows of sales: {step.fields.slice(0, -1).join(", ")} and{" "}
                    {step.fields.at(-1)}.
                </p>
            </section>
            <section class="pivot-zones">
                <For each={ZONES}>
                    {([zone, label]) => (
                        <div
                            class="pivot-zone"
                            classList={{ over: over() === zone }}
                            data-testid={FMT.pivot.zone}
                            data-zone={zone}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setOver(zone);
                            }}
                            onDragLeave={() => setOver(null)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setOver(null);
                                const field = e.dataTransfer?.getData("text/plain") ?? "";
                                if (step.fields.includes(field)) move(field, zone);
                            }}
                        >
                            <div class="hands-cap">{label}</div>
                            <div class="pivot-zl">
                                <For
                                    each={layout()[zone]}
                                    fallback={<span class="pivot-drop">Drop here</span>}
                                >
                                    {(field) => <Chip field={field} zone={zone} />}
                                </For>
                            </div>
                        </div>
                    )}
                </For>
            </section>
            <section class="pivot-out">
                <div class="hands-cap">
                    PivotTable
                    <For each={layout().filter}>
                        {(field) => (
                            <label class="pivot-filter">
                                {field}:
                                <select
                                    data-testid={FMT.pivot.quarterFilter}
                                    data-field={field}
                                    value={filters()[field] ?? "All"}
                                    onChange={(e) =>
                                        setFilters({
                                            ...filters(),
                                            [field]: e.currentTarget.value,
                                        })
                                    }
                                >
                                    <For each={["All", ...values(field)]}>
                                        {(v) => <option value={v}>{v}</option>}
                                    </For>
                                </select>
                            </label>
                        )}
                    </For>
                </div>
                <div data-testid={FMT.pivot.table}>
                    <Show
                        when={table()}
                        fallback={
                            <div class="hands-empty">
                                <Svg parts={iconParts("table-2")} />
                                <span>Add a number field to Values to see totals.</span>
                            </div>
                        }
                    >
                        {(t) => (
                            <table class="pivot-table">
                                <thead>
                                    <tr>
                                        <th>{t().rowField ?? ""}</th>
                                        <For each={t().colKeys}>
                                            {(c) => (
                                                <th>{t().colField ? c : `Sum of ${t().value}`}</th>
                                            )}
                                        </For>
                                        <Show when={t().colField}>
                                            <th>Total</th>
                                        </Show>
                                    </tr>
                                </thead>
                                <tbody>
                                    <For each={t().rowKeys}>
                                        {(r) => (
                                            <tr>
                                                <th>{t().rowField ? r : "Total"}</th>
                                                <For each={t().colKeys}>
                                                    {(c) => {
                                                        const v = () =>
                                                            t().cells.get(r)?.get(c) ?? 0;
                                                        return (
                                                            <td
                                                                classList={{
                                                                    max:
                                                                        v() === t().max &&
                                                                        t().rowKeys.length > 1,
                                                                }}
                                                            >
                                                                {show(v())}
                                                            </td>
                                                        );
                                                    }}
                                                </For>
                                                <Show when={t().colField}>
                                                    <td class="pivot-rowtotal">
                                                        {show(t().rowTotals.get(r) ?? 0)}
                                                    </td>
                                                </Show>
                                            </tr>
                                        )}
                                    </For>
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <th>Total</th>
                                        <For each={t().colKeys}>
                                            {(c) => <td>{show(t().colTotals.get(c) ?? 0)}</td>}
                                        </For>
                                        <Show when={t().colField}>
                                            <td>{show(t().total)}</td>
                                        </Show>
                                    </tr>
                                </tfoot>
                            </table>
                        )}
                    </Show>
                </div>
            </section>
            <section class="pivot-answer">
                <p class="hands-question">
                    <Rich text={step.question} os={props.os} />
                </p>
                <div class="pivot-answers" role="radiogroup" aria-label="Answer">
                    <For each={step.options}>
                        {(option) => (
                            <button
                                type="button"
                                role="radio"
                                class="btn"
                                classList={{ on: answer() === option }}
                                aria-checked={answer() === option}
                                data-testid={FMT.pivot.answer}
                                data-value={option}
                                disabled={props.state.passed}
                                onClick={() => {
                                    setAnswer(option);
                                    session.note({
                                        lead: `Answer: ${option}.`,
                                        detail: "Press Check.",
                                    });
                                }}
                            >
                                {option}
                            </button>
                        )}
                    </For>
                </div>
            </section>
        </div>
    );
}

export default function PivotView(props: FormatViewProps) {
    const target = (): PivotStep | null => {
        const { step } = props;
        return pivot.is(step) ? step : null;
    };
    return (
        <Show when={target()} keyed>
            {(step) => <PivotStage {...props} step={step} />}
        </Show>
    );
}
