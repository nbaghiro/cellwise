import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-EXERCISE. Listed journeys that aren't written yet.

surface("APP-EXERCISE", () => {
    test("APP-EXERCISE-15 a reload mid-exercise starts again at step 1, still started", notWritten);
    test("APP-EXERCISE-16 browser Back mid-step leaves like the close button", notWritten);
    test("APP-EXERCISE-17 start over resets the steps, hints and timer", notWritten);
    test("APP-EXERCISE-18 reset this step restores its starting sheet", notWritten);
    test("APP-EXERCISE-19 a started exercise opens on changed content at step 1", notWritten);
});
