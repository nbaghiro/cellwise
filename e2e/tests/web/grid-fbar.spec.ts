import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-FBAR. Listed journeys that aren't written yet.

surface("GRID-FBAR", () => {
    test("GRID-FBAR-05 typing an address in the name box jumps to it", notWritten);
    test("GRID-FBAR-06 typing a range or name in the name box selects it", notWritten);
});
