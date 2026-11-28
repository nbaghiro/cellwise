// A small chart drawn from a sheet range, as the ribbon's Insert tab makes it: labels from the
// first column when it holds text, series names from the first row when it holds text.
import { valueText } from "@cellwise/exercises";
import type { ChartType, ExerciseSheet } from "@cellwise/exercises";
import { columnName, parseRange } from "@cellwise/grid/model";
import { For, Index, Show } from "solid-js";

interface Series {
    readonly name: string;
    readonly values: readonly number[];
}

export interface ChartData {
    readonly labels: readonly string[];
    readonly series: readonly Series[];
}

const addr = (r: number, c: number) => `${columnName(c)}${String(r + 1)}`;

export function chartData(sheet: ExerciseSheet, ref: string): ChartData {
    const { sheet: name, range } = sheet.resolve(ref);
    const p = parseRange(range);
    if (!p) return { labels: [], series: [] };
    const v = (r: number, c: number) => sheet.getValue(name, addr(r, c));
    const headRow = typeof v(p.top, p.right) === "string";
    const labelCol = p.right > p.left && typeof v(p.bottom, p.left) === "string";
    const r0 = headRow ? p.top + 1 : p.top;
    const c0 = labelCol ? p.left + 1 : p.left;
    const labels: string[] = [];
    for (let r = r0; r <= p.bottom; r++)
        labels.push(labelCol ? valueText(v(r, p.left)) : String(r - r0 + 1));
    const series: Series[] = [];
    for (let c = c0; c <= p.right; c++) {
        const head = v(p.top, c);
        series.push({
            name: headRow ? valueText(head) : `Series ${String(c - c0 + 1)}`,
            values: labels.map((_, i) => {
                const x = v(r0 + i, c);
                return typeof x === "number" ? x : 0;
            }),
        });
    }
    return { labels, series };
}

const COLOURS = [
    "var(--primary)",
    "var(--ref2)",
    "var(--ref4)",
    "var(--ref3)",
    "var(--ref5)",
    "var(--ref6)",
];
const colour = (i: number) => COLOURS[i % COLOURS.length] ?? "var(--primary)";

export function ChartSvg(props: {
    type: ChartType;
    data: ChartData;
    width?: number;
    height?: number;
}) {
    const w = () => props.width ?? 440;
    const h = () => props.height ?? 200;
    const pad = { l: 46, r: 14, t: 16, b: 30 };
    const all = () => props.data.series.flatMap((s) => s.values);
    const max = () => Math.max(0, ...all());
    const min = () => Math.min(0, ...all());
    const inner = () => ({ w: w() - pad.l - pad.r, h: h() - pad.t - pad.b });
    const y = (v: number) => pad.t + inner().h - ((v - min()) / (max() - min() || 1)) * inner().h;
    const step = () => inner().w / (props.data.labels.length || 1);
    const pie = () => {
        const vals = (props.data.series[0]?.values ?? []).map((v) => Math.max(0, v));
        const total = vals.reduce((a, b) => a + b, 0) || 1;
        const cx = w() / 2 - 70;
        const cy = h() / 2;
        const r = Math.min(inner().h, inner().w) / 2;
        let a0 = -Math.PI / 2;
        return vals.map((v) => {
            const a1 = a0 + (v / total) * Math.PI * 2;
            const large = a1 - a0 > Math.PI ? 1 : 0;
            const d = `M${String(cx)},${String(cy)} L${String(cx + r * Math.cos(a0))},${String(cy + r * Math.sin(a0))} A${String(r)},${String(r)} 0 ${String(large)} 1 ${String(cx + r * Math.cos(a1))},${String(cy + r * Math.sin(a1))} Z`;
            a0 = a1;
            return { d, legendX: cx + r + 30 };
        });
    };
    return (
        <svg
            class="chart-svg"
            viewBox={`0 0 ${String(w())} ${String(h())}`}
            role="img"
            aria-label={`${props.type} chart`}
        >
            <Show
                when={all().length}
                fallback={
                    <text x={w() / 2} y={h() / 2} text-anchor="middle" class="chart-m">
                        Select numbers to chart
                    </text>
                }
            >
                <Show
                    when={props.type !== "pie"}
                    fallback={
                        <Index each={pie()}>
                            {(slice, i) => (
                                <>
                                    <path
                                        d={slice().d}
                                        fill={colour(i)}
                                        stroke="var(--panel)"
                                        stroke-width="1.5"
                                    />
                                    <rect
                                        x={slice().legendX}
                                        y={20 + i * 18}
                                        width="10"
                                        height="10"
                                        fill={colour(i)}
                                    />
                                    <text x={slice().legendX + 16} y={29 + i * 18} class="chart-t">
                                        {props.data.labels[i] ?? ""}
                                    </text>
                                </>
                            )}
                        </Index>
                    }
                >
                    <For each={[0, 1, 2, 3, 4]}>
                        {(k) => {
                            const v = () => min() + ((max() - min()) * k) / 4;
                            return (
                                <>
                                    <line
                                        x1={pad.l}
                                        x2={w() - pad.r}
                                        y1={y(v())}
                                        y2={y(v())}
                                        class="chart-g"
                                    />
                                    <text
                                        x={pad.l - 6}
                                        y={y(v()) + 4}
                                        text-anchor="end"
                                        class="chart-m"
                                    >
                                        {Math.round(v()).toLocaleString("en-US")}
                                    </text>
                                </>
                            );
                        }}
                    </For>
                    <Index each={props.data.labels}>
                        {(label, i) => (
                            <text
                                x={pad.l + step() * i + step() / 2}
                                y={h() - 10}
                                text-anchor="middle"
                                class="chart-m"
                            >
                                {label().slice(0, 6)}
                            </text>
                        )}
                    </Index>
                    <Index each={props.data.series}>
                        {(s, si) => (
                            <Show
                                when={props.type === "line"}
                                fallback={
                                    <Index each={s().values}>
                                        {(v, i) => {
                                            const bw = () =>
                                                (step() * 0.7) / props.data.series.length;
                                            return (
                                                <rect
                                                    x={
                                                        pad.l +
                                                        step() * i +
                                                        step() * 0.15 +
                                                        bw() * si
                                                    }
                                                    y={Math.min(y(v()), y(0))}
                                                    width={Math.max(1, bw() - 1)}
                                                    height={Math.abs(y(v()) - y(0))}
                                                    fill={colour(si)}
                                                />
                                            );
                                        }}
                                    </Index>
                                }
                            >
                                <polyline
                                    points={s()
                                        .values.map(
                                            (v, i) =>
                                                `${String(pad.l + step() * i + step() / 2)},${String(y(v))}`,
                                        )
                                        .join(" ")}
                                    fill="none"
                                    stroke={colour(si)}
                                    stroke-width="2.5"
                                />
                            </Show>
                        )}
                    </Index>
                </Show>
            </Show>
        </svg>
    );
}
