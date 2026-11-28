// Assemble: tap tokens from the bank into the slots; the preview runs the formula as it grows. A
// placed token goes back when tapped, Backspace removes the last one and Enter checks.
import { showValue } from "@cellwise/exercises";
import assemble, {
    applyAssemble,
    assembleHint,
    bankOf,
    formulaOf,
    judgeAssemble,
    previewValue,
} from "@cellwise/exercises/formats/assemble";
import type { AssembleStep } from "@cellwise/exercises/formats/assemble";
import { createMemo, createSignal, For, onMount, Show, untrack } from "solid-js";
import { FMT } from "../../testids";
import type { FormatViewProps } from "../format-view";
import { FormulaText } from "../learn/formula";
import "../learn/learn.css";
import { SheetView } from "../sheet-view";

function Assemble(props: FormatViewProps & { step: AssembleStep }) {
    const bank = untrack(() => bankOf(props.step));
    // Indexes into the bank, in the order they were placed.
    const [placed, setPlaced] = createSignal<readonly number[]>([]);
    const tokens = () => placed().map((k) => bank[k]?.text ?? "");
    let slots: HTMLDivElement | undefined;

    const preview = createMemo(() => {
        const sheet = props.sheet;
        if (!placed().length || !sheet) return null;
        const formula = formulaOf(tokens());
        return { formula, value: previewValue(sheet, props.step.target, formula) };
    });

    onMount(() => {
        props.session.bind({
            check: () => {
                applyAssemble(
                    props.session,
                    props.step,
                    judgeAssemble(props.step, tokens(), props.sheet),
                );
            },
            hint: (level) => ({
                level,
                message: assembleHint(props.step, level, tokens()),
                cells: [],
            }),
        });
        slots?.focus();
    });

    const take = (k: number) => {
        if (!props.state.passed) setPlaced((p) => [...p, k]);
    };
    const giveBack = (j: number) => {
        if (!props.state.passed) setPlaced((p) => p.filter((_, i) => i !== j));
    };

    return (
        <div class="lf-assemble" data-testid={FMT.assemble.root}>
            <Show when={props.sheet} keyed>
                {(sheet) => (
                    <SheetView
                        sheet={sheet}
                        os={props.os}
                        marks={props.state.marks}
                        readOnly
                        start={props.step.target}
                    />
                )}
            </Show>
            <div class="lf-card lf-asm">
                <div class="lf-asm-h">
                    <span class="lf-mono lf-muted">{props.step.target}</span>
                    <span class="lf-muted">
                        Tap tokens to add them. Tap a placed token to take it back.{" "}
                        <span class="lf-kbd">Backspace</span> removes the last one.
                    </span>
                </div>
                <div
                    class="lf-slots"
                    tabindex="0"
                    ref={(el) => (slots = el)}
                    aria-label="Formula being built"
                    data-testid={FMT.assemble.slots}
                    onKeyDown={(e) => {
                        if (e.key === "Backspace") {
                            e.preventDefault();
                            if (!props.state.passed) setPlaced((p) => p.slice(0, -1));
                        } else if (e.key === "Enter") {
                            e.preventDefault();
                            props.session.primary();
                        }
                    }}
                >
                    <span class="lf-eq">=</span>
                    <For each={placed()}>
                        {(k, j) => (
                            <button
                                type="button"
                                class="lf-tok placed"
                                data-testid={FMT.assemble.placed}
                                data-value={bank[k]?.text ?? ""}
                                onClick={() => {
                                    giveBack(j());
                                }}
                            >
                                {bank[k]?.text ?? ""}
                            </button>
                        )}
                    </For>
                    <span class="lf-caret" aria-hidden="true" />
                </div>
                <div class="lf-preview" data-testid={FMT.assemble.preview}>
                    <Show
                        when={preview()}
                        fallback={
                            <span class="lf-muted">The result appears here as you build.</span>
                        }
                    >
                        {(p) => (
                            <>
                                <span class="lf-mono">
                                    <FormulaText formula={p().formula} />
                                </span>
                                <span class="lf-muted" aria-hidden="true">
                                    →
                                </span>
                                <b class="lf-mono">
                                    {showValue(p().value, props.step.valueFormat)}
                                </b>
                            </>
                        )}
                    </Show>
                </div>
                <div class="lf-bank" data-testid={FMT.assemble.bank}>
                    <For each={bank}>
                        {(token, k) => (
                            <button
                                type="button"
                                class="lf-tok"
                                data-testid={FMT.assemble.token}
                                data-value={token.text}
                                disabled={placed().includes(k()) || props.state.passed}
                                onClick={() => {
                                    take(k());
                                }}
                            >
                                {token.text}
                            </button>
                        )}
                    </For>
                </div>
            </div>
        </div>
    );
}

export default function AssembleView(props: FormatViewProps) {
    return (
        <Show when={assemble.is(props.step) ? props.step : null} keyed>
            {(step) => <Assemble {...props} step={step} />}
        </Show>
    );
}
