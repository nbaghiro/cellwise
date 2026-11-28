import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-TOOLS. Listed journeys that aren't written yet.

surface("GRID-TOOLS", () => {
    test("GRID-TOOLS-01 freeze panes keeps the header row and column in place", notWritten);
    test("GRID-TOOLS-02 find and replace changes every match", notWritten);
    test("GRID-TOOLS-03 go to special selects the blanks", notWritten);
    test("GRID-TOOLS-04 remove duplicates says how many went", notWritten);
    test("GRID-TOOLS-05 text to columns splits on a comma", notWritten);
    test("GRID-TOOLS-06 sort and filter from the ribbon and headers", notWritten);
    test("GRID-TOOLS-07 a note shows its marker and text", notWritten);
    test("GRID-TOOLS-08 a checkbox cell toggles TRUE and FALSE", notWritten);
    test("GRID-TOOLS-09 print preview follows page setup", notWritten);
});
