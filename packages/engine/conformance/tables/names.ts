import { block, e, group, v } from "../build";
import type { Action, ConformanceCase, WorkbookSetup } from "../types";

function book(actions?: Action[]): WorkbookSetup {
    const setup: WorkbookSetup = {
        sheets: [
            {
                name: "Sheet1",
                cells: {
                    ...block("A1", [
                        ["Region", "Sales"],
                        ["North", 100],
                        ["South", 250],
                        ["North", 50],
                        ["East", 75],
                    ]),
                    C1: 9,
                },
            },
            { name: "Sheet2", cells: { A1: 3 } },
        ],
        names: [
            { name: "TaxRate", refersTo: "=0.2" },
            { name: "Sales", refersTo: "=Sheet1!$B$2:$B$5" },
            { name: "Region", refersTo: "=Sheet1!$A$2:$A$5" },
            { name: "Fee", refersTo: "=Sheet1!$C$1" },
            { name: "Total", refersTo: "=SUM(Sheet1!$B$2:$B$5)" },
            { name: "Primes", refersTo: "={2,3,5,7}" },
            { name: "Rate", refersTo: "=0.1" },
            { name: "Rate", refersTo: "=0.5", scope: "Sheet2" },
            { name: "Units", refersTo: "=Sheet2!$A$1" },
        ],
    };
    if (actions) setup.actions = actions;
    return setup;
}

const nm = group("names", "names", "formulas", book(), "Sheet1!J1");
nm.add("=100*TaxRate", v(20), { note: "A name for a constant." });
nm.add("=taxrate*100", v(20), { note: "Names match regardless of case." });
nm.add("=SUM(Sales)", v(475));
nm.add('=SUMIFS(Sales,Region,"North")', v(150), { unit: "everyday-functions" });
nm.add("=COUNTA(Region)", v(4));
nm.add("=INDEX(Sales,2)", v(250));
nm.add("=Missing*2", e("#NAME?"));
nm.add("=Fee+1", v(10));
nm.add("=Total", v(475), { note: "A name can hold a formula." });
nm.add("=Total*TaxRate", v(95));
nm.add("=SUM(Primes)", v(17), { note: "A name for an array constant." });
nm.add('=SUM(INDIRECT("Sales"))', v(475), { note: "INDIRECT accepts a name." });
nm.add("=Rate", v(0.1), { note: "On Sheet1 only the workbook-scoped Rate is visible." });
nm.add("=Rate", v(0.5), {
    target: "Sheet2!J1",
    note: "A sheet-scoped name wins over a workbook name on its own sheet.",
});
nm.add("=Sheet2!Rate", v(0.5), { note: "A sheet-scoped name is reached from another sheet." });
nm.add("=Units*2", v(6), { note: "A name can point at another sheet." });
nm.add('=XLOOKUP("East",Region,Sales)', v(75), { unit: "lookups" });
nm.add("=MAX(Sales)-MIN(Sales)", v(200));
nm.add("=ROWS(Sales)", v(4));
nm.add("=AVERAGE(Sales)*TaxRate", v(23.75));

const edits = group("name-edits", "names", "formulas");
edits.add(undefined, e("#REF!"), {
    setup: book([
        { set: { sheet: "Sheet1", cell: "J10", input: "=Fee*2" } },
        { deleteRows: { sheet: "Sheet1", first: 1, count: 1 } },
    ]),
    target: "Sheet1!J9",
    note: "Deleting the row of a single-cell name turns the name into =Sheet1!#REF!.",
});
edits.add(undefined, v(575), {
    setup: book([
        { set: { sheet: "Sheet1", cell: "J10", input: "=SUM(Sales)" } },
        { insertRows: { sheet: "Sheet1", before: 3, count: 1 } },
        { set: { sheet: "Sheet1", cell: "B3", input: 100 } },
    ]),
    target: "Sheet1!J11",
    note: "Inserting a row inside a named range widens the name to $B$2:$B$6.",
});
edits.add(undefined, v(375), {
    setup: book([
        { set: { sheet: "Sheet1", cell: "J10", input: "=SUM(Sales)" } },
        { deleteRows: { sheet: "Sheet1", first: 2, count: 1 } },
    ]),
    target: "Sheet1!J9",
    note: "Deleting a row inside a named range shrinks the name.",
});
edits.add(undefined, v(30), {
    setup: book([
        { set: { sheet: "Sheet1", cell: "J10", input: "=TaxRate*150" } },
        { set: { sheet: "Sheet1", cell: "J11", input: "=J10" } },
    ]),
    target: "Sheet1!J11",
});

export const nameCases: ConformanceCase[] = [...nm.cases, ...edits.cases];
