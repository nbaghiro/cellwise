import { block, e, group, v } from "../build";
import type { ConformanceCase, WorkbookSetup } from "../types";

const book: WorkbookSetup = {
    sheets: [
        {
            name: "Sheet1",
            cells: {
                ...block("A1", [
                    ["Name", "Score"],
                    ["Ana", 82],
                    ["Ben", 95],
                    ["Cy", 67],
                    ["Dee", 95],
                ]),
                ...block("D1", [[10, 20, 30]]),
            },
        },
    ],
    names: [{ name: "Scores", refersTo: "=Sheet1!$B$2:$B$5" }],
};

const at = group("implicit", "implicit-intersection", "dynamic-arrays", book);
at.add("=@B2:B5", v(95), {
    target: "H3",
    note: "@ picks the cell on the formula's own row (implicit intersection operator docs).",
});
at.add("=@B2:B5", e("#VALUE!"), {
    target: "H9",
    note: "No cell of the range shares the formula's row.",
});
at.add("=@D1:F1", v(20), { target: "E7", note: "A row range intersects on the column." });
at.add("=@D1:F1", e("#VALUE!"), { target: "H7" });
at.add("=@A2", v("Ana"), { target: "H9", note: "A single cell is unchanged." });
at.add("=@SEQUENCE(3)", v(1), {
    target: "H9",
    note: "@ on an array takes its top-left value.",
});
at.add("=@{5,6,7}", v(5), { target: "H9" });
at.add("=@Scores", v(67), { target: "H4", note: "@ applies to a name for a range." });
at.add("=SUM(@B2:B5)", v(95), { target: "H5" });
at.add("=@B2:B5*2", v(134), { target: "H4" });
at.add("=@A:A", v("Cy"), { target: "H4" });

export const implicitCases: ConformanceCase[] = at.cases;
