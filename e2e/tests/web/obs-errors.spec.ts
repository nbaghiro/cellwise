import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, OBS-ERRORS. Listed journeys that aren't written yet.

surface("OBS-ERRORS", () => {
    test("OBS-ERRORS-04 a missing format chunk shows the error screen with Reload", notWritten);
});
