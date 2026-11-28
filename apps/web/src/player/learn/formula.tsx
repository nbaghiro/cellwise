import { tokenize } from "@cellwise/engine";
import { For } from "solid-js";

interface Part {
    readonly text: string;
    /** Reference colour 1 to 6, the same one the grid gives that reference. */
    readonly color?: number;
}

function partsOf(formula: string): Part[] {
    const body = formula.startsWith("=") ? formula.slice(1) : formula;
    try {
        const parts: Part[] = [{ text: "=" }];
        const seen = new Map<string, number>();
        let last = 0;
        for (const t of tokenize(body)) {
            if (t.type !== "ref") continue;
            const key = t.text.replace(/\$/g, "").toUpperCase();
            if (!seen.has(key)) seen.set(key, (seen.size % 6) + 1);
            if (t.start > last) parts.push({ text: body.slice(last, t.start) });
            parts.push({ text: t.text, color: seen.get(key) ?? 1 });
            last = t.end;
        }
        if (last < body.length) parts.push({ text: body.slice(last) });
        return parts;
    } catch {
        return [{ text: formula }];
    }
}

/** A formula with each reference in its grid colour. */
export function FormulaText(props: { formula: string }) {
    return (
        <For each={partsOf(props.formula)}>
            {(part) =>
                part.color ? (
                    <span style={{ color: `var(--ref${String(part.color)})` }}>{part.text}</span>
                ) : (
                    part.text
                )
            }
        </For>
    );
}
