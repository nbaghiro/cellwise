import { notWritten, pending, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, CONTENT-FORMULAS. Listed journeys that aren't written yet.

surface("CONTENT-FORMULAS", () => {
    test(
        "CONTENT-FORMULAS-01 every Formulas exercise passes with its reference solution",
        notWritten,
    );
    test("CONTENT-FORMULAS-02 typed values don't pass steps that check formulas", notWritten);
    test("CONTENT-FORMULAS-03 every Formulas exercise finishes through the exercise page", () => {
        pending("APP-EXERCISE");
        notWritten();
    });
});
