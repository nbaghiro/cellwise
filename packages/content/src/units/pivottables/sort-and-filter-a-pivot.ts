import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import { defineExercise } from "../../schema";
import { fieldsOf, filterTo, pick, SALES, STORES, tick, top, total } from "./sales";

const tea = top(SALES, "Store", "Units", { Product: "Tea" });

const oneProduct: PivotStep = {
    format: "pivot",
    title: "Filter to one product",
    task: "The tea supplier wants to know which store to send the most stock to. Count units by store, for tea only.",
    concept:
        "A field in Filters doesn't show in the table. It only decides which rows are counted, so the table stays one column wide.",
    source: SALES,
    fields: fieldsOf(SALES),
    question: "Which store sold the most tea?",
    options: [...STORES],
    answer: tea,
    needs: {
        value: "Units",
        dims: ["Store"],
        filter: { field: "Product", value: "Tea" },
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    hints: [
        "Units by store, with Product used to keep only tea.",
        "Focus Product and press F, then choose Tea above the table.",
        "Rows: Store. Values: Units. Filters: Product set to Tea.",
    ],
    done: {
        lead: `${tea}: ${total(SALES, "Units", { Store: tea, Product: "Tea" }).toLocaleString("en-US")} teas.`,
        detail: "Change the filter to Coffee and the order changes with it.",
    },
    solution: [tick("Store"), tick("Units"), ...filterTo("Product", "Tea"), pick(tea)],
};

const sort: ChoiceStep = {
    format: "choice",
    title: "Largest first",
    cols: 1,
    task: "Your PivotTable lists stores A to Z with Sum of Revenue beside them. Your manager wants the biggest store at the top.",
    question: "What do you do?",
    options: [
        {
            label: "Right-click a store name and sort Z to A",
            why: "That sorts by the names, so Harbour comes before Downtown whatever they took.",
        },
        {
            label: "Right-click a Sum of Revenue cell and sort Largest to Smallest",
            why: "Sorting from a value cell orders the stores by their totals.",
        },
        {
            label: "Sort the source list by Revenue, then refresh",
            why: "A PivotTable keeps its own order. Sorting the source doesn't change it.",
        },
    ],
    answer: 1,
    explain:
        "Sort from a value cell to order the rows by their totals. The sort stays when the PivotTable refreshes, so a store that grows moves up on its own.",
    hints: ["You want to sort by the totals, not by the names."],
    solution: [{ do: "press", key: "2" }],
};

const valueFilter: ChoiceStep = {
    format: "choice",
    title: "Only the big stores",
    cols: 1,
    task: "Show only the stores that took more than $45,000.00. Store is in Rows and Sum of Revenue in Values.",
    question: "Which filter does that?",
    options: [
        {
            label: "Store's dropdown, then Label Filters, Greater Than",
            why: "Label filters compare the names, such as stores that begin with H. They can't see the totals.",
        },
        {
            label: "Store's dropdown, then Value Filters, Greater Than",
            why: "Value filters keep the items whose total passes the test.",
        },
        {
            label: "Put Revenue in Filters and set it to 45000",
            why: "That keeps only source rows with a revenue of exactly 45000, and there aren't any.",
        },
    ],
    answer: 1,
    explain:
        "Value Filters, Greater Than, Sum of Revenue, 45000 leaves Downtown, Airport and Harbour. Campus comes back on its own if its total passes the line after a refresh.",
    hints: ["The test is on each store's total, not on its name."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "sort-and-filter-a-pivot",
    title: "Sort and filter a pivot",
    description: "Rank the rows and keep the ones you need.",
    level: "starter",
    minutes: 6,
    icon: "arrow-down-wide-narrow",
    access: "pro",
    format: "pivot",
    steps: [oneProduct, sort, valueFilter],
});
