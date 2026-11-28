// Copy in exercises is plain text with three marks: `code` for addresses and formulas, **bold**,
// and [[shortcutId]] for a key chord written for the learner's keyboard. Renderers turn the parts
// into elements; plainText gives the words for labels and tests.
import { isShortcutId, shortcutLabel } from "./keys";
import type { Os, ShortcutId } from "./keys";

export type RichText = string;

/** Feedback and hint text: a short lead in bold, then the detail. */
export interface Message {
    readonly lead: RichText;
    readonly detail?: RichText;
}

export type RichPart =
    | { readonly kind: "text"; readonly text: string }
    | { readonly kind: "code"; readonly text: string }
    | { readonly kind: "bold"; readonly text: string }
    | { readonly kind: "keys"; readonly shortcut: ShortcutId; readonly text: string };

const MARK = /`([^`]+)`|\*\*([^*]+)\*\*|\[\[([A-Za-z]+)\]\]/g;

export function richParts(text: RichText, os: Os): RichPart[] {
    const out: RichPart[] = [];
    let at = 0;
    for (const m of text.matchAll(MARK)) {
        if (m.index > at) out.push({ kind: "text", text: text.slice(at, m.index) });
        const [whole, code, bold, key] = m;
        if (code !== undefined) out.push({ kind: "code", text: code });
        else if (bold !== undefined) out.push({ kind: "bold", text: bold });
        else if (key !== undefined && isShortcutId(key))
            out.push({ kind: "keys", shortcut: key, text: shortcutLabel(key, os) });
        else out.push({ kind: "text", text: whole });
        at = m.index + whole.length;
    }
    if (at < text.length) out.push({ kind: "text", text: text.slice(at) });
    return out;
}

/** The words a reader sees, with the marks removed. */
export function plainText(text: RichText, os: Os): string {
    return richParts(text, os)
        .map((p) => p.text)
        .join("");
}

export function messageText(message: Message, os: Os): string {
    const lead = plainText(message.lead, os);
    return message.detail ? `${lead} ${plainText(message.detail, os)}` : lead;
}

/** Fills {name} placeholders, leaving unknown ones as written. */
export function fillTemplate(text: RichText, vars: Readonly<Record<string, string>>): RichText {
    return text.replace(/\{(\w+)\}/g, (whole, name: string) => vars[name] ?? whole);
}

export function fillMessage(message: Message, vars: Readonly<Record<string, string>>): Message {
    const lead = fillTemplate(message.lead, vars);
    return message.detail === undefined
        ? { lead }
        : { lead, detail: fillTemplate(message.detail, vars) };
}

/** Wraps a value in code marks, for addresses and formulas inside messages. */
export const code = (text: string): RichText => `\`${text}\``;
