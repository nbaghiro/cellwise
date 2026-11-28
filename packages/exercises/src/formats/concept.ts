// A concept card: one idea in two or three sentences, with a small live example beside it. Nothing
// is checked, so Continue is ready straight away.
import { defineFormat } from "../core/format";
import type { RichText } from "../core/text";
import type { StepBase } from "../core/types";

/** The live examples a concept card can show. */
export const ILLUSTRATIONS = ["refs", "precedence", "lookup", "fill", "links"] as const;
export type Illustration = (typeof ILLUSTRATIONS)[number];

export interface ConceptStep extends StepBase {
    /** The idea itself, shown on the card above the example. */
    readonly idea: RichText;
    readonly illus: Illustration;
}

const SAMPLE: readonly ConceptStep[] = [
    {
        format: "concept",
        illus: "refs",
        title: "Relative and absolute references",
        idea: "A reference without dollar signs moves when you copy the formula. A **$** before the column letter or the row number stops that part from moving.",
        task: "Cycle through the four forms on the right and see where each copy points.",
    },
    {
        format: "concept",
        illus: "precedence",
        title: "Order of operations",
        idea: "Excel multiplies and divides before it adds and subtracts. Brackets go first of all.",
        task: "Switch between the two formulas and compare the results.",
    },
    {
        format: "concept",
        illus: "lookup",
        title: "Find a value in a table",
        idea: "**XLOOKUP** takes three things: what to look for, where to look, and what to bring back. It finds the first match in the look-in range and returns the value from the same row of the return range.",
        task: "Try a few SKUs on the right, including one that isn't in the table.",
    },
];

const concept = defineFormat<ConceptStep>({
    id: "concept",
    label: "Concept",
    icon: "lightbulb",
    kicker: "New idea",
    family: "learn",
    description: "A short explanation with a small live example to play with.",
    checked: false,
    idle: () => "Try the example on the right, then continue.",
    validate: (step) => {
        const problems: string[] = [];
        if (!step.idea.trim()) problems.push("A concept card needs its idea.");
        if (!ILLUSTRATIONS.includes(step.illus)) problems.push(`No example called ${step.illus}.`);
        return problems;
    },
    sample: {
        format: "concept",
        steps: SAMPLE,
    },
});

export default concept;
