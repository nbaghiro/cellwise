import { block, e, group, v } from "../build";
import type { Action, ConformanceCase, WorkbookSetup } from "../types";

function book(actions?: Action[]): WorkbookSetup {
    const setup: WorkbookSetup = {
        sheets: [
            { name: "Summary", cells: {} },
            { name: "Jan", cells: { A1: "Sales", B2: 100, B3: 10, B5: 1 } },
            { name: "Feb", cells: { A1: "Sales", B2: 200, B3: 20 } },
            { name: "Mar", cells: { A1: "Sales", B2: 300, B3: "n/a" } },
            {
                name: "Prices",
                cells: block("A1", [
                    ["Item", "Price"],
                    ["Apple", 1.2],
                    ["Pear", 0.8],
                    ["Plum", 2],
                ]),
            },
            { name: "Q1 Data", cells: { A1: 42 } },
        ],
    };
    if (actions) setup.actions = actions;
    return setup;
}

const xs = group("sheets", "sheets", "formulas", book(), "Summary!B2");
xs.add("=Jan!B2", v(100));
xs.add("=jan!B2", v(100), { note: "Sheet names match regardless of case." });
xs.add("=Jan!B2+Feb!B2", v(300));
xs.add("=SUM(Jan!B2,Feb!B2)", v(300));
xs.add("=SUM(Jan:Mar!B2)", v(600), { note: "A 3-D reference spans every sheet from Jan to Mar." });
xs.add("=AVERAGE(Jan:Mar!B2)", v(200));
xs.add("=COUNT(Jan:Mar!B2:B3)", v(5), { note: "The text in Mar!B3 is not counted." });
xs.add("=SUM(Jan:Mar!B2:B3)", v(630));
xs.add("=MAX(Jan:Mar!B2)", v(300));
xs.add("='Q1 Data'!A1", v(42), { note: "A sheet name with a space is quoted." });
xs.add("=Prices!B2*2", v(2.4));
xs.add('=VLOOKUP("Pear",Prices!A2:B4,2,FALSE)', v(0.8), { unit: "lookups" });
xs.add('=XLOOKUP("Plum",Prices!A:A,Prices!B:B)', v(2), { unit: "lookups" });
xs.add('=INDEX(Prices!B2:B4,MATCH("Apple",Prices!A2:A4,0))', v(1.2), { unit: "lookups" });
xs.add("=SUM(Prices!B2:B4)", v(4));
xs.add("=Nope!A1", e("#REF!"), {
    confidence: "check",
    note: "Excel asks for a file when a sheet name is unknown; cancelling leaves #REF!.",
});
xs.add('=INDIRECT("Jan!B2")', v(100));
xs.add("=INDIRECT(\"'Q1 Data'!A1\")", v(42));
xs.add('=SUMIFS(Jan!B2:B3,Jan!B2:B3,">50")', v(100), { unit: "everyday-functions" });
xs.add("=Jan!B2/Feb!B2", v(0.5));
xs.add('=Jan!A1&" in Jan"', v("Sales in Jan"));

const edit = group("sheet-edits", "sheets", "formulas");
edit.add(undefined, v(400), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=SUM(Jan:Mar!B2)" } },
        { deleteSheet: "Feb" },
    ]),
    target: "Summary!B2",
    note: "Deleting a sheet inside a 3-D range drops its values (3-D reference docs).",
});
edit.add(undefined, v(300), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=SUM(Jan:Mar!B2)" } },
        { deleteSheet: "Mar" },
    ]),
    target: "Summary!B2",
    note: "Deleting an end sheet shrinks the range to Jan:Feb (3-D reference docs).",
});
edit.add(undefined, e("#REF!"), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Feb!B2" } },
        { deleteSheet: "Feb" },
    ]),
    target: "Summary!B2",
});
edit.add(undefined, v(200), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Feb!B2" } },
        { renameSheet: { from: "Feb", to: "February" } },
    ]),
    target: "Summary!B2",
    note: "Renaming a sheet rewrites references to it.",
});
edit.add(undefined, e("#REF!"), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Jan!B5" } },
        { deleteRows: { sheet: "Jan", first: 5, count: 1 } },
    ]),
    target: "Summary!B2",
});
edit.add(undefined, v(500), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Feb!B2+Mar!B2" } },
        { set: { sheet: "Feb", cell: "B2", input: 200 } },
    ]),
    target: "Summary!B2",
});
edit.add(undefined, v(350), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Jan!B2+Mar!B2" } },
        { set: { sheet: "Jan", cell: "B2", input: 50 } },
    ]),
    target: "Summary!B2",
    note: "A change on another sheet recalculates the dependent formula.",
});
edit.add(undefined, v(10), {
    setup: book([
        { set: { sheet: "Summary", cell: "B2", input: "=Jan!B3" } },
        { deleteRows: { sheet: "Jan", first: 1, count: 1 } },
    ]),
    target: "Summary!B2",
    note: "Deleting Jan row 1 rewrites the reference to Jan!B2, where the 10 now sits.",
});

export const sheetCases: ConformanceCase[] = [...xs.cases, ...edit.cases];
