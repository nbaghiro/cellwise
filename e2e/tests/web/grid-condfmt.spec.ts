import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-CONDFMT. Listed journeys that aren't written yet.

surface("GRID-CONDFMT", () => {
    test("GRID-CONDFMT-01 a highlight rule fills the cells it matches", notWritten);
    test("GRID-CONDFMT-02 the fill follows a value across the threshold", notWritten);
    test("GRID-CONDFMT-03 colour scales and data bars span the range", notWritten);
    test("GRID-CONDFMT-04 a formula rule highlights whole rows", notWritten);
});
