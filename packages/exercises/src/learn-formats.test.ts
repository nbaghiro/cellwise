import { describe, expect, it } from "vitest";
import { replayStep } from "./core/replay";
import { FormatRegistry } from "./core/registry";
import { StepSession } from "./core/session";
import { createSheet } from "./core/sheet";
import type { FormatDefinition } from "./core/format";
import type { StepBase } from "./core/types";
import assemble, { assembleHint, bankOf, judgeAssemble } from "./formats/assemble";
import kase, { caseIntro } from "./formats/case";
import choice, { judgeChoice } from "./formats/choice";
import concept from "./formats/concept";
import explore, { judgeExplore } from "./formats/explore";
import guided from "./formats/guided";
import predict, { judgePredict, readTyped } from "./formats/predict";

const FORMATS = [concept, guided, predict, explore, choice, assemble, kase];

function registry(): FormatRegistry {
    return FormatRegistry.fromModules(
        Object.fromEntries(FORMATS.map((f) => [`./formats/${f.id}.ts`, { default: f }])),
    );
}

/** Authoring problems in a format's sample, by step title. */
function sampleProblems<S extends StepBase>(format: FormatDefinition<S>): string[] {
    return format.sample.steps.flatMap((step) =>
        format.is(step) ? (format.validate?.(step) ?? []).map((p) => `${step.title}: ${p}`) : [],
    );
}

function stepOf<S extends StepBase>(format: FormatDefinition<S>, at = 0): S {
    const step = format.sample.steps[at];
    if (!step || !format.is(step)) throw new Error(`No ${format.id} step ${String(at)}`);
    return step;
}

describe("the learn formats", () => {
    it("register under their file names with valid samples", () => {
        const r = registry();
        expect(r.ids()).toEqual([
            "assemble",
            "case",
            "choice",
            "concept",
            "explore",
            "guided",
            "predict",
        ]);
        expect(sampleProblems(concept)).toEqual([]);
        expect(sampleProblems(guided)).toEqual([]);
        expect(sampleProblems(predict)).toEqual([]);
        expect(sampleProblems(explore)).toEqual([]);
        expect(sampleProblems(choice)).toEqual([]);
        expect(sampleProblems(assemble)).toEqual([]);
        expect(sampleProblems(kase)).toEqual([]);
    });

    it("play every sample step from its written solution", () => {
        const formats = registry();
        for (const f of [concept, guided, predict, explore, choice, assemble]) {
            const session = new StepSession(f.sample, { formats: (id) => formats.get(id) });
            for (const step of f.sample.steps) {
                const { unhandled } = replayStep(session);
                expect(unhandled, `${f.id}: ${step.title}`).toEqual([]);
                expect(session.state.passed, `${f.id}: ${step.title}`).toBe(true);
                expect(session.state.misses, `${f.id}: ${step.title}`).toBe(0);
                session.next();
            }
            expect(session.state.done).toBe(true);
        }
    });
});

describe("predict", () => {
    const options = stepOf(predict);
    const typed = stepOf(predict, 2);

    it("asks for an answer before judging", () => {
        expect(judgePredict(options, { pick: null }).message.lead).toBe("Pick an answer first.");
        expect(judgePredict(typed, { typed: "  " }).message.lead).toBe("Type a number first.");
    });

    it("names the right option after a wrong one", () => {
        const verdict = judgePredict(options, { pick: 0 });
        expect(verdict.kind).toBe("wrong");
        expect(verdict.message.lead).toBe("Not quite. It's =D4*G3.");
    });

    it("reads typed numbers loosely", () => {
        expect(readTyped(" $1,250 ")).toBe(1250);
        expect(readTyped("12 50")).toBe(1250);
        expect(readTyped("abc")).toBeNull();
        expect(judgePredict(typed, { typed: "1250.004" }).kind).toBe("right");
        const wrong = judgePredict(typed, { typed: "125" });
        expect(wrong.message.lead).toBe("Not quite. The answer is $1,250.00.");
    });
});

describe("explore", () => {
    const step = stepOf(explore);

    it("wants the slider moved, then an answer", () => {
        expect(judgeExplore(step, 2, 1).message.lead).toBe(
            "Move the slider through its range first.",
        );
        expect(judgeExplore(step, 3, null).message.lead).toBe("Pick an answer first.");
        const wrong = judgeExplore(step, 3, 0);
        expect(wrong).toMatchObject({ kind: "wrong", message: { lead: "Look again." } });
        expect(judgeExplore(step, 5, 1).kind).toBe("right");
    });
});

describe("choice", () => {
    const step = stepOf(choice);

    it("gives the picked card's why", () => {
        expect(judgeChoice(step, 1).message).toEqual({
            lead: "Not that one.",
            detail: "Six slices of similar size are hard to compare, and a pie hides the order of months.",
        });
        expect(judgeChoice(step, 0).kind).toBe("right");
    });
});

describe("assemble", () => {
    const step = stepOf(assemble);
    const sheet = () => createSheet(step.sheet === "keep" ? {} : step.sheet);

    it("mixes the bank the same way every time", () => {
        const order = bankOf(step).map((t) => t.text);
        expect(order).toEqual(bankOf(step).map((t) => t.text));
        expect([...order].sort()).toEqual([...step.tokens, ...(step.extra ?? [])].sort());
        expect(order).not.toEqual([...step.tokens, ...(step.extra ?? [])]);
    });

    it("judges on the value, with the reference's messages", () => {
        expect(judgeAssemble(step, [], sheet()).message.lead).toBe("The formula is empty.");
        expect(judgeAssemble(step, [")", "COUNTIF(", "C2:C8"], sheet()).message.lead).toBe(
            "That formula returns #NAME?.",
        );
        expect(
            judgeAssemble(step, ["SUMIF(", "C2:C8", ", ", '">1000"', ")"], sheet()).message.lead,
        ).toBe("It returns 3735, not 3.");
        const right = judgeAssemble(step, step.tokens, sheet());
        expect(right).toMatchObject({ ok: true, formula: '=COUNTIF(C2:C8, ">1000")' });
    });

    it("catches a formula that is right only for today's data", () => {
        const fixed = { ...step, tokens: ["3"], expect: { formula: '=COUNTIF(C2:C8,">1000")' } };
        expect(judgeAssemble(fixed, ["3"], sheet()).message.lead).toBe(
            "Right value, wrong reason.",
        );
    });

    it("points at the first token out of place", () => {
        expect(assembleHint(step, 2, ["SUMIF(", "C2:C8"]).lead).toBe("Token 1 is out of place.");
        expect(assembleHint(step, 2, ["COUNTIF("]).detail).toBe("The next token is `C2:C8`.");
        expect(assembleHint(step, 3, []).detail).toBe('`=COUNTIF(C2:C8, ">1000")`');
    });
});

describe("case", () => {
    it("opens with an intro that needs no check", () => {
        const intro = caseIntro(kase.sample);
        expect(intro?.minutes).toBe(15);
        const formats = registry();
        const session = new StepSession(kase.sample, { formats: (id) => formats.get(id) });
        expect(session.state.passed).toBe(true);
        expect(session.state.primary.label).toBe("Continue");
    });
});
