import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import { defineExercise } from "../../schema";
import {
    fieldsOf,
    filterTo,
    money,
    pick,
    PRODUCTS,
    SALES,
    STORES,
    tick,
    top,
    total,
} from "./sales";

const FIELDS = fieldsOf(SALES);
const sandwiches = top(SALES, "Store", "Revenue", { Product: "Sandwiches" });

const crossTab: PivotStep = {
    format: "pivot",
    title: "Stores by product",
    task: "Build a PivotTable with stores down the side and products across the top, totalling revenue.",
    concept:
        "Rows and Columns both split the data. With a field in each, every cell is the total for one pair, such as Harbour and Tea.",
    source: SALES,
    fields: FIELDS,
    question: "Which store took the most from sandwiches?",
    options: [...STORES],
    answer: sandwiches,
    needs: {
        value: "Revenue",
        dims: ["Store", "Product"],
        dimWhy: {
            Store: "The question compares stores. Put Store in Rows.",
            Product: "You need sandwiches on their own. Put Product in Columns.",
        },
    },
    hints: [
        "You need revenue split two ways: by store and by product.",
        "Rows: Store. Columns: Product. Values: Revenue.",
        "Read down the Sandwiches column for the largest number.",
    ],
    done: {
        lead: `${sandwiches}, with ${money(total(SALES, "Revenue", { Store: sandwiches, Product: "Sandwiches" }))}.`,
        detail: "Downtown takes the most overall, but travellers buy sandwiches.",
    },
    solution: [tick("Store"), tick("Product"), tick("Revenue"), pick(sandwiches)],
};

const q1 = top(SALES, "Store", "Units", { Quarter: "Q1" });

const filtered: PivotStep = {
    format: "pivot",
    title: "Only the first quarter",
    task: "Total units by store, counting January to March only.",
    concept:
        "Filters removes rows before anything is added up. Put a field there, then choose the value to keep from the dropdown above the table.",
    source: SALES,
    fields: FIELDS,
    question: "Which store sold the most units in Q1?",
    options: [...STORES],
    answer: q1,
    needs: {
        value: "Units",
        dims: ["Store"],
        filter: { field: "Quarter", value: "Q1" },
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    hints: [
        "Count units by store, then keep only the Q1 rows.",
        "Focus Quarter and press F to move it to Filters, then choose Q1.",
        "Rows: Store. Values: Units. Filters: Quarter set to Q1.",
    ],
    done: {
        lead: `${q1}: ${total(SALES, "Units", { Store: q1, Quarter: "Q1" }).toLocaleString("en-US")} units in Q1.`,
        detail: "Students fill Campus in term time. Set the filter to Q2 and it drops to last.",
    },
    solution: [tick("Store"), tick("Units"), ...filterTo("Quarter", "Q1"), pick(q1)],
};

const airport = top(SALES, "Product", "Revenue", { Store: "Airport" });

const flipped: PivotStep = {
    format: "pivot",
    title: "Turn it round",
    task: "This time put products down the side and stores across the top, and total revenue again.",
    concept:
        "Either way round holds the same totals. Put the field with more items in Rows so the table stays narrow.",
    source: SALES,
    fields: FIELDS,
    question: "Which product brought the Airport store the most revenue?",
    options: [...PRODUCTS],
    answer: airport,
    needs: {
        value: "Revenue",
        dims: ["Product", "Store"],
        dimWhy: {
            Product: "The question compares products. Put Product in Rows.",
            Store: "You need the Airport store on its own. Put Store in Columns.",
        },
    },
    hints: [
        "Products go in Rows this time, stores in Columns.",
        "Rows: Product. Columns: Store. Values: Revenue.",
        "Read down the Airport column.",
    ],
    done: {
        lead: `${airport}, with ${money(total(SALES, "Revenue", { Store: "Airport", Product: airport }))}.`,
        detail: "The Airport sells more coffees, but a sandwich costs more than twice as much.",
    },
    solution: [tick("Product"), tick("Store"), tick("Revenue"), pick(airport)],
};

export default defineExercise({
    slug: "rows-columns-values",
    title: "Rows, columns, values",
    description: "Arrange fields to answer a question.",
    level: "starter",
    minutes: 6,
    icon: "layout-grid",
    access: "pro",
    format: "pivot",
    steps: [crossTab, filtered, flipped],
});
