import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, APP-LOADING. Listed journeys that aren't written yet.

surface("APP-LOADING", () => {
    test("APP-LOADING-01 a slow catalogue shows the shell and a placeholder", notWritten);
    test("APP-LOADING-02 units and exercises show placeholders while loading", notWritten);
    test("APP-LOADING-03 signed out with the API down, the library offers Try again", notWritten);
    test("APP-LOADING-04 signed in with the API down, cached data shows", notWritten);
    test("APP-LOADING-05 Try again loads the screen without a page reload", notWritten);
    test("APP-LOADING-06 a failed exercise load links back to its unit", notWritten);
});
