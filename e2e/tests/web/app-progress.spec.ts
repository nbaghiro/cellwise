import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-PROGRESS. Listed journeys that aren't written yet.

surface("APP-PROGRESS", () => {
    test("APP-PROGRESS-09 malformed settings fall back to the default keyboard", notWritten);
    test("APP-PROGRESS-10 an unknown version is left untouched", notWritten);
    test("APP-PROGRESS-11 a quota error keeps the session working with a notice", notWritten);
    test("APP-PROGRESS-12 two tabs finishing at once keep both completions", notWritten);
    test("APP-PROGRESS-13 the ui, runs and drill keys hold their shapes", notWritten);
});
