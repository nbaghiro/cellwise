import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import { defineExercise } from "../../schema";
import { fieldsOf, money, pick, SALES, STORES, tick, top, total } from "./sales";

const FIELDS = fieldsOf(SALES);
const best = top(SALES, "Store", "Revenue");

const byStore: PivotStep = {
    format: "pivot",
    title: "Revenue by store",
    task: "The chain's six months of sales are in one long list. Build a PivotTable that totals revenue for each store.",
    concept:
        "A PivotTable groups the rows of a list and adds up a number for each group. Rows decides the groups and Values decides what's added up.",
    source: SALES,
    fields: FIELDS,
    question: "Which store took the most revenue?",
    options: [...STORES],
    answer: best,
    needs: {
        value: "Revenue",
        dims: ["Store"],
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    hints: [
        "You need one row per store, with revenue added up beside it.",
        "Tick Store, then tick Revenue.",
        "Rows: Store. Values: Revenue. Then pick the largest total.",
    ],
    done: {
        lead: `${best}, with ${money(total(SALES, "Revenue", { Store: best }))}.`,
        detail: "96 rows became four totals. The shaded cell is the largest.",
    },
    solution: [tick("Store"), tick("Revenue"), pick(best)],
};

const bestProduct = top(SALES, "Product", "Units");

const byProduct: PivotStep = {
    format: "pivot",
    title: "Units by product",
    task: "Same list, new question: how many of each product did the chain sell?",
    concept:
        "Units holds how many were sold, so it's the number to add up here, not Revenue. Untick a field, or use its ×, to take it out again.",
    source: SALES,
    fields: FIELDS,
    question: "Which product sold the most units?",
    options: ["Coffee", "Tea", "Pastries", "Sandwiches"],
    answer: bestProduct,
    needs: {
        value: "Units",
        dims: ["Product"],
        dimWhy: { Product: "The question compares products. Put Product in Rows." },
    },
    hints: [
        "The question is about how many were sold, not how much they made.",
        "Tick Product, then tick Units.",
        "Rows: Product. Values: Units.",
    ],
    done: {
        lead: `${bestProduct}: ${total(SALES, "Units", { Product: bestProduct }).toLocaleString("en-US")} sold.`,
        detail: "A new question took two ticks, with no formulas to rewrite.",
    },
    solution: [tick("Product"), tick("Units"), pick(bestProduct)],
};

export default defineExercise({
    slug: "your-first-pivottable",
    title: "Your first PivotTable",
    description: "Totals by store in a few clicks.",
    level: "starter",
    minutes: 5,
    icon: "table-2",
    access: "free",
    format: "pivot",
    steps: [byStore, byProduct],
});
