// A small Excel ribbon over a grid: tabs, the current selection and buttons. Format and AutoSum
// buttons press the same keys as their shortcut, so the grid does the work either way; tables,
// charts, highlight rules and frozen panes go to the sheet's state through applyRibbon. Bottom
// border and fill show only when the format holds them, through decorate.
import { iconParts, isIconName } from "@cellwise/brand";
import type { ExerciseSheet, Os } from "@cellwise/exercises";
import { shortcutLabel } from "@cellwise/exercises";
import { applyRibbon, RIBBON_BUTTONS, RIBBON_TABS } from "@cellwise/exercises/formats/exam-task";
import type { RibbonAction, RibbonButton, RibbonTab } from "@cellwise/exercises/formats/exam-task";
import type { Grid } from "@cellwise/grid";
import { GRID } from "@cellwise/grid";
import { createEffect, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { RIBBON } from "../../testids";
import { Svg } from "../../ui/svg";
import "./ribbon.css";

interface Keys {
    readonly code: string;
    readonly key: string;
    readonly mod?: boolean;
    readonly shift?: boolean;
    readonly alt?: boolean;
}

const GRID_KEYS: Partial<Record<RibbonAction, Keys>> = {
    bold: { code: "KeyB", key: "b", mod: true },
    cur: { code: "Digit4", key: "$", mod: true, shift: true },
    pct: { code: "Digit5", key: "%", mod: true, shift: true },
    int: { code: "Digit1", key: "!", mod: true, shift: true },
    sum: { code: "Equal", key: "=", alt: true },
};

const DEFAULT_THRESHOLD = 1000;

export interface RibbonProps {
    readonly grid: Grid | null;
    readonly sheet: ExerciseSheet;
    readonly os: Os;
    readonly tabs?: readonly RibbonTab[] | undefined;
    /** The starting value in the highlight rule's threshold box. */
    readonly threshold?: number | undefined;
    /** Bottom border and fill, which the workbook doesn't hold: the format decides where they go. */
    readonly decorate?: ((kind: "border" | "fill", cells: readonly string[]) => void) | undefined;
    readonly onAction?: (action: RibbonAction, range: string) => void;
}

export function Ribbon(props: RibbonProps) {
    const tabs = () => props.tabs ?? RIBBON_TABS;
    const [tab, setTab] = createSignal<RibbonTab>(tabs()[0] ?? "Home");
    const decorated = (b: RibbonButton) => b.action === "bb" || b.action === "fill";
    const buttons = () =>
        RIBBON_BUTTONS[tab()].filter((b) => props.decorate !== undefined || !decorated(b));
    const [selection, setSelection] = createSignal("");
    const [threshold, setThreshold] = createSignal(
        untrack(() => props.threshold) ?? DEFAULT_THRESHOLD,
    );

    createEffect(() => {
        const g = props.grid;
        if (!g) return;
        setSelection(g.selection);
        const off = g.on((e) => {
            if (e.type === "select" || e.type === "cmd") setSelection(g.selection);
        });
        onCleanup(off);
    });

    const press = (g: Grid, keys: Keys) => {
        const body = g.root.querySelector(`[data-testid="${GRID.body}"]`);
        if (!body) return;
        g.focus();
        body.dispatchEvent(
            new KeyboardEvent("keydown", {
                key: keys.key,
                code: keys.code,
                ctrlKey: !!keys.mod && props.os === "win",
                metaKey: !!keys.mod && props.os === "mac",
                shiftKey: !!keys.shift,
                altKey: !!keys.alt,
                bubbles: true,
                cancelable: true,
            }),
        );
    };

    const apply = (action: RibbonAction) => {
        const g = props.grid;
        if (!g) return;
        const range = g.selection;
        const keys = GRID_KEYS[action];
        if (keys) press(g, keys);
        else if (action === "bb" || action === "fill") {
            const cells = props.sheet.resolve(`${g.activeSheet}!${range}`).addrs;
            props.decorate?.(action === "bb" ? "border" : "fill", cells);
            g.focus();
        } else {
            applyRibbon(props.sheet, action, range, {
                sheetName: g.activeSheet,
                threshold: threshold(),
            });
            g.focus();
        }
        props.onAction?.(action, range);
    };

    return (
        <div class="ribbon" data-testid={RIBBON.root}>
            <div class="ribbon-tabs" role="tablist" aria-label="Ribbon">
                <For each={tabs()}>
                    {(t) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={t === tab()}
                            data-testid={RIBBON.tab}
                            data-value={t}
                            onMouseDown={(e) => {
                                e.preventDefault();
                            }}
                            onClick={() => setTab(t)}
                        >
                            {t}
                        </button>
                    )}
                </For>
                <span class="ribbon-sel" data-testid={RIBBON.selection} aria-label="Selection">
                    {selection()}
                </span>
            </div>
            <div class="ribbon-buttons" role="toolbar" aria-label={`${tab()} tab`}>
                <For each={buttons()}>
                    {(b) => (
                        <button
                            type="button"
                            data-testid={RIBBON.action}
                            data-value={b.action}
                            title={
                                b.shortcut
                                    ? `${b.label} (${shortcutLabel(b.shortcut, props.os)})`
                                    : b.label
                            }
                            onMouseDown={(e) => {
                                e.preventDefault();
                            }}
                            onClick={() => {
                                apply(b.action);
                            }}
                        >
                            <Show when={isIconName(b.icon) ? b.icon : null}>
                                {(name) => <Svg parts={iconParts(name())} />}
                            </Show>
                            <span>{b.label}</span>
                        </button>
                    )}
                </For>
                <Show when={tab() === "Format"}>
                    <label class="ribbon-threshold">
                        Greater than
                        <input
                            type="number"
                            data-testid={RIBBON.threshold}
                            value={threshold()}
                            aria-label="Highlight threshold"
                            onInput={(e) => setThreshold(Number(e.currentTarget.value) || 0)}
                        />
                    </label>
                </Show>
            </div>
        </div>
    );
}
