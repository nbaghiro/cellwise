import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, FMT-SHEETCHECKS. Listed journeys that aren't written yet.

surface("FMT-SHEETCHECKS", () => {
    test("FMT-SHEETCHECKS-07 the table check passes on name, range and header", notWritten);
    test("FMT-SHEETCHECKS-08 the conditional formatting check passes on the rule", notWritten);
    test("FMT-SHEETCHECKS-09 the remove duplicates result check passes", notWritten);
    test("FMT-SHEETCHECKS-10 the text to columns result check passes", notWritten);
    test("FMT-SHEETCHECKS-11 the notes check passes on cell and text", notWritten);
    test("FMT-SHEETCHECKS-12 the frozen panes check passes outside exam tasks", notWritten);
});
