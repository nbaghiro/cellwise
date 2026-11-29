import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import { defineExercise } from "../../schema";
import { fieldsOf, filterTo, money, pick, SALES, STORES, tick, top, total } from "./sales";

const q2 = top(SALES, "Store", "Revenue", { Quarter: "Q2" });

const filter: PivotStep = {
    format: "pivot",
    title: "A slicer is a filter",
    task: "A Quarter slicer with Q1 and Q2 buttons does the same job as Quarter in Filters. Use Filters here: total revenue by store for Q2.",
    concept:
        "A slicer shows every value of a field as a button, so anyone reading the report can see what's filtered and change it with one click.",
    source: SALES,
    fields: fieldsOf(SALES),
    question: "Which store took the most revenue in Q2?",
    options: [...STORES],
    answer: q2,
    needs: {
        value: "Revenue",
        dims: ["Store"],
        filter: { field: "Quarter", value: "Q2" },
        dimWhy: { Store: "The question compares stores. Put Store in Rows." },
    },
    hints: [
        "Revenue by store, with Quarter set to Q2.",
        "Rows: Store. Values: Revenue. Filters: Quarter set to Q2.",
    ],
    done: {
        lead: `${q2}, with ${money(total(SALES, "Revenue", { Store: q2, Quarter: "Q2" }))}.`,
        detail: "Switch the filter to Q1 and Campus climbs from last to second.",
    },
    solution: [tick("Store"), tick("Revenue"), ...filterTo("Quarter", "Q2"), pick(q2)],
};

const connect: ChoiceStep = {
    format: "choice",
    title: "One slicer, two PivotTables",
    cols: 1,
    task: "Your report has revenue by store and units by product, both built from the same source. A Quarter slicer filters only the first.",
    question: "How do you make it filter both?",
    options: [
        {
            label: "Copy the slicer next to the second PivotTable",
            why: "The copy is still connected to the first PivotTable only.",
        },
        {
            label: "Select the slicer, then Report Connections, and tick the second PivotTable",
            why: "One slicer can drive every PivotTable built from the same source.",
        },
        {
            label: "Put Quarter in Filters on the second one too",
            why: "That gives it its own filter, which you'd have to change by hand each time.",
        },
    ],
    answer: 1,
    explain:
        "Report Connections is on the Slicer tab, and it's also on the slicer's right-click menu. Once both are ticked, one click on Q2 filters the whole report.",
    hints: ["The slicer has a setting for which PivotTables it controls."],
    solution: [{ do: "press", key: "2" }],
};

const timeline: ChoiceStep = {
    format: "choice",
    title: "Timelines need dates",
    cols: 1,
    task: "You want a timeline so readers can drag across any run of months. The source has three date-like fields.",
    question: "Which one can a timeline use?",
    options: [
        {
            label: "Order date, holding dates such as 14 Mar 2026",
            why: "A timeline needs real dates, and this field has them.",
        },
        {
            label: "Month, holding text such as Mar",
            why: "Mar is text. Excel can't place it on a calendar, so it isn't offered.",
        },
        {
            label: "Quarter, holding text such as Q1",
            why: "Q1 is text, so it suits a slicer, not a timeline.",
        },
    ],
    answer: 0,
    explain:
        "Insert, then Timeline lists only fields that hold dates. A timeline can then step by days, months, quarters or years, whatever the source's detail.",
    hints: ["A timeline is a calendar. What can Excel put on one?"],
    solution: [{ do: "press", key: "1" }],
};

const twoStores: ChoiceStep = {
    format: "choice",
    title: "Two buttons at once",
    cols: 1,
    task: "A Store slicer shows four buttons. You want Harbour and Campus together.",
    question: "How?",
    options: [
        {
            label: "Click Harbour, then click Campus",
            why: "The second click replaces the first, so you'd see Campus alone.",
        },
        {
            label: "Turn on Multi-Select at the top of the slicer, then click both",
            why: "With Multi-Select on, each click adds or removes a button.",
        },
        {
            label: "Click Harbour, then Shift-click Campus",
            why: "Shift picks everything between the two. The buttons run A to Z, so Downtown comes too.",
        },
    ],
    answer: 1,
    explain:
        "Multi-Select is the button with ticks at the top of the slicer. The Clear Filter button beside it brings every store back.",
    hints: ["The slicer has a button for picking more than one."],
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "slicers-and-timelines",
    title: "Slicers and timelines",
    description: "Buttons and date bars that filter a pivot.",
    level: "stretch",
    minutes: 7,
    icon: "sliders-horizontal",
    access: "pro",
    format: "pivot",
    steps: [filter, connect, timeline, twoStores],
});
