// A small Excel ribbon over a grid: tabs, the current selection and buttons. Format and AutoSum
// buttons press the same keys as their shortcut, so the grid does the work either way; tables,
// charts, highlight rules and frozen panes go to the sheet's state through applyRibbon. Bottom
// border and fill show only when the format holds them, through decorate.
import { iconParts, isIconName } from "@cellwise/brand";
import type { ExerciseSheet, Os } from "@cellwise/exercises";
import { shortcutLabel } from "@cellwise/exercises";
import {
    addRule,
    applyFormatCode,
    applyRibbon,
    DEFAULT_THRESHOLD,
    RIBBON_BUTTONS,
    RIBBON_TABS,
} from "@cellwise/exercises/formats/exam-task";
import type { RibbonAction, RibbonButton, RibbonTab } from "@cellwise/exercises/formats/exam-task";
import type { Grid } from "@cellwise/grid";
import { GRID } from "@cellwise/grid";
import { formatValue } from "@cellwise/grid/model";
import { createEffect, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { CF_RULE, FORMAT_CODE, RIBBON } from "../../testids";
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

export interface RibbonProps {
    readonly grid: Grid | null;
    readonly sheet: ExerciseSheet;
    readonly os: Os;
    readonly tabs?: readonly RibbonTab[] | undefined;
    /** The starting value in the rule box. */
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
    const [ruleValue, setRuleValue] = createSignal(
        String(untrack(() => props.threshold) ?? DEFAULT_THRESHOLD),
    );
    /** The range the New rule dialog adds its rule to, while it's open. */
    const [newRuleOn, setNewRuleOn] = createSignal<{ sheet: string; range: string } | null>(null);
    const [formula, setFormula] = createSignal("");
    /** The range the Custom format dialog formats, and the cell its sample shows, while open. */
    const [codeOn, setCodeOn] = createSignal<{
        sheet: string;
        range: string;
        cell: string;
    } | null>(null);
    const [code, setCode] = createSignal("");
    /** Bumped on every change to the sheet, so the Table name box follows new and renamed tables. */
    const [version, setVersion] = createSignal(0);
    createEffect(() => {
        const off = props.sheet.onChange(() => setVersion((v) => v + 1));
        onCleanup(off);
    });
    const table = () => {
        version();
        const g = props.grid;
        const cell = selection().split(":")[0];
        if (!g || !cell) return null;
        return props.sheet.tableLook(g.activeSheet, cell)?.name ?? null;
    };
    const rename = (input: HTMLInputElement, from: string) => {
        const to = input.value.trim();
        if (to === from) return;
        try {
            props.sheet.engine.renameTable(from, to);
            props.sheet.updateFeatures((f) => f);
        } catch {
            input.value = from;
        }
    };
    const sample = (on: { sheet: string; cell: string }) => {
        const value = props.sheet.getValue(on.sheet, on.cell);
        try {
            return code().trim()
                ? formatValue(value, { code: code().trim() })
                : props.sheet.display(on.sheet, on.cell);
        } catch {
            return "";
        }
    };
    /** True between the rule box taking focus and the end of the click that gave it focus. */
    let justFocused = false;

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
        } else if (action === "fmtcode") {
            const cell = range.split(":")[0] ?? range;
            setCode(props.sheet.explicitFormat(g.activeSheet, cell).code ?? "");
            setCodeOn({ sheet: g.activeSheet, range, cell });
        } else if (action === "cfnew") {
            setFormula("");
            setNewRuleOn({ sheet: g.activeSheet, range });
        } else {
            applyRibbon(props.sheet, action, range, {
                sheetName: g.activeSheet,
                value: ruleValue(),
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
                <Show when={table()} keyed>
                    {(name) => (
                        <label class="ribbon-threshold">
                            Table name
                            <input
                                type="text"
                                data-testid={RIBBON.tableName}
                                value={name}
                                spellcheck={false}
                                onFocus={(e) => {
                                    e.currentTarget.select();
                                    justFocused = true;
                                }}
                                onMouseUp={(e) => {
                                    // Safari clears the selection when the focusing click ends.
                                    if (justFocused) e.preventDefault();
                                    justFocused = false;
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        rename(e.currentTarget, name);
                                        props.grid?.focus();
                                    } else if (e.key === "Escape") {
                                        e.currentTarget.value = name;
                                        props.grid?.focus();
                                    }
                                }}
                                onBlur={(e) => {
                                    rename(e.currentTarget, name);
                                }}
                            />
                        </label>
                    )}
                </Show>
                <Show when={tab() === "Format"}>
                    <label class="ribbon-threshold">
                        Rule value
                        <input
                            type="text"
                            data-testid={RIBBON.threshold}
                            value={ruleValue()}
                            title="A number, a cell such as =$H$1, text, or a period such as Last 7 days"
                            onFocus={(e) => {
                                e.currentTarget.select();
                                justFocused = true;
                            }}
                            onMouseUp={(e) => {
                                // Safari clears the selection when the focusing click ends.
                                if (justFocused) e.preventDefault();
                                justFocused = false;
                            }}
                            onInput={(e) => setRuleValue(e.currentTarget.value)}
                        />
                    </label>
                </Show>
            </div>
            <Show when={codeOn()} keyed>
                {(on) => (
                    <form
                        class="ribbon-rule"
                        role="dialog"
                        aria-label="Custom format"
                        data-testid={FORMAT_CODE.root}
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFormatCode(props.sheet, `${on.sheet}!${on.range}`, code().trim());
                            setCodeOn(null);
                            props.grid?.focus();
                        }}
                    >
                        <p class="ribbon-rule-head">Custom format for {on.range}</p>
                        <label class="ribbon-rule-formula">
                            Type
                            <input
                                type="text"
                                data-testid={FORMAT_CODE.input}
                                value={code()}
                                placeholder="0.0%"
                                spellcheck={false}
                                autofocus
                                onInput={(e) => setCode(e.currentTarget.value)}
                            />
                        </label>
                        <p class="ribbon-rule-note">
                            Sample: <span class="mono">{sample(on) || "nothing to show"}</span>
                        </p>
                        <div class="ribbon-rule-actions">
                            <button
                                type="button"
                                onClick={() => {
                                    setCodeOn(null);
                                    props.grid?.focus();
                                }}
                            >
                                Cancel
                            </button>
                            <button type="submit" class="primary" data-testid={FORMAT_CODE.ok}>
                                OK
                            </button>
                        </div>
                    </form>
                )}
            </Show>
            <Show when={newRuleOn()} keyed>
                {(on) => (
                    <form
                        class="ribbon-rule"
                        role="dialog"
                        aria-label="New rule"
                        data-testid={CF_RULE.root}
                        onSubmit={(e) => {
                            e.preventDefault();
                            const text = formula().trim();
                            if (!text) return;
                            const range = on.range.includes(":")
                                ? on.range
                                : `${on.range}:${on.range}`;
                            addRule(props.sheet, {
                                sheet: on.sheet,
                                range,
                                type: "formula",
                                formula: text.startsWith("=") ? text : `=${text}`,
                            });
                            setNewRuleOn(null);
                            props.grid?.focus();
                        }}
                    >
                        <p class="ribbon-rule-head">New rule for {on.range}</p>
                        <label class="ribbon-rule-kind">
                            <input type="radio" name="cf-rule-kind" checked />
                            Use a formula to decide which cells to format
                        </label>
                        <label class="ribbon-rule-formula">
                            Formula
                            <input
                                type="text"
                                data-testid={CF_RULE.formula}
                                value={formula()}
                                placeholder={'=$D2="Late"'}
                                spellcheck={false}
                                onInput={(e) => setFormula(e.currentTarget.value)}
                            />
                        </label>
                        <p class="ribbon-rule-note">
                            Write it for the top-left cell. A $ keeps a column or row fixed as the
                            rule moves across the range.
                        </p>
                        <div class="ribbon-rule-actions">
                            <button
                                type="button"
                                onClick={() => {
                                    setNewRuleOn(null);
                                    props.grid?.focus();
                                }}
                            >
                                Cancel
                            </button>
                            <button type="submit" class="primary" data-testid={CF_RULE.ok}>
                                OK
                            </button>
                        </div>
                    </form>
                )}
            </Show>
        </div>
    );
}
