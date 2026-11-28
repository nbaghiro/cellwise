import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-RENDER. Listed journeys that aren't written yet.

surface("GRID-RENDER", () => {
    test("GRID-RENDER-07 a circular reference shows a warning naming the cells", notWritten);
    test("GRID-RENDER-08 manual calculation waits for F9", notWritten);
    test("GRID-RENDER-09 seeded RAND values stay the same across checks", notWritten);
});
