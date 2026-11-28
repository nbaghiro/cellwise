import { notWritten, surface, test } from "../../src/support";

// Ids from .docs/e2e-surfaces.md, GRID-TABLES. Listed journeys that aren't written yet.

surface("GRID-TABLES", () => {
    test("GRID-TABLES-01 format as table draws the header, bands and filters", notWritten);
    test("GRID-TABLES-02 a calculated column fills with structured references", notWritten);
    test("GRID-TABLES-03 a table column reference sums and follows new rows", notWritten);
    test("GRID-TABLES-04 typing under the table grows it", notWritten);
});
