import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-KEYS. Listed journeys that aren't written yet.

surface("GRID-KEYS", () => {
    test("GRID-KEYS-15 copy and paste shifts relative references", notWritten);
    test("GRID-KEYS-16 cut and paste moves values and repoints formulas", notWritten);
    test("GRID-KEYS-17 plain text from the clipboard fills a block of cells", notWritten);
    test("GRID-KEYS-18 redo brings back an undone change", notWritten);
    test("GRID-KEYS-19 paste skips locked cells", notWritten);
    test("GRID-KEYS-20 drills only ask for keys the grid handles", notWritten);
});
