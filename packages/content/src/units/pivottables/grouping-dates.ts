import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import type { PivotStep } from "@cellwise/exercises/formats/pivot";
import { defineExercise } from "../../schema";
import { fieldsOf, filterTo, MONTHS, money, pick, tick, top, total, WEEKLY } from "./sales";

const group: ChoiceStep = {
    format: "choice",
    title: "Too many rows",
    cols: 1,
    task: "The chain's takings are recorded once a week, so Date in Rows gives 26 rows, one per week. You want one row per month, without touching the source.",
    question: "What do you do?",
    options: [
        {
            label: "Format the dates as mmm so they read Jan, Feb and Mar",
            why: "Each week is still its own row. It just reads Jan five times.",
        },
        {
            label: "Right-click a date, choose Group, then pick Months",
            why: "Grouping folds the weeks into months, and you can pick Quarters and Years too.",
        },
        {
            label: "Sort the dates oldest to newest",
            why: "Sorting puts the weeks in order but keeps all 26 of them.",
        },
    ],
    answer: 1,
    explain:
        "Group works on any date field. Pick Months and Quarters together and the field list gains a Quarters field beside Months, ready to drag like any other.",
    hints: ["You want Excel to treat many dates as one month, not just show them differently."],
    solution: [{ do: "press", key: "2" }],
};

const FIELDS = fieldsOf(WEEKLY);
const bestMonth = top(WEEKLY, "Months", "Revenue");

const months: PivotStep = {
    format: "pivot",
    title: "Totals by month",
    task: "The dates are grouped by Months and Quarters. Total revenue by month.",
    concept:
        "Months holds the month each week falls in, so Months in Rows gives six rows instead of 26.",
    source: WEEKLY,
    fields: FIELDS,
    question: "Which month took the most?",
    options: [...MONTHS],
    answer: bestMonth,
    needs: {
        value: "Revenue",
        dims: ["Months"],
        dimWhy: { Months: "The question compares months. Put Months in Rows, not Date." },
    },
    hints: [
        "Use the grouped field, not Date.",
        "Rows: Months. Values: Revenue.",
        "Read down Sum of Revenue for the shaded cell.",
    ],
    done: {
        lead: `${bestMonth}, with ${money(total(WEEKLY, "Revenue", { Months: bestMonth }))}.`,
        detail: "March has five weeks starting in it, and spring is busy. Put Date in Rows to see each week.",
    },
    solution: [tick("Months"), tick("Revenue"), pick(bestMonth)],
};

const campus = top(WEEKLY, "Quarters", "Revenue", { Store: "Campus" });

const quarters: PivotStep = {
    format: "pivot",
    title: "Quarters for one store",
    task: "The Campus manager says the second quarter was quieter. Check it: total revenue by quarter for Campus only.",
    source: WEEKLY,
    fields: FIELDS,
    question: "Which quarter did Campus take more in?",
    options: ["Qtr1", "Qtr2"],
    answer: campus,
    needs: {
        value: "Revenue",
        dims: ["Quarters"],
        filter: { field: "Store", value: "Campus" },
        dimWhy: { Quarters: "The question compares quarters. Put Quarters in Rows." },
    },
    hints: [
        "Revenue by quarter, with Store used to keep only Campus.",
        "Rows: Quarters. Values: Revenue. Filters: Store set to Campus.",
    ],
    done: {
        lead: `${campus}, by ${money(total(WEEKLY, "Revenue", { Store: "Campus", Quarters: "Qtr1" }) - total(WEEKLY, "Revenue", { Store: "Campus", Quarters: "Qtr2" }))}.`,
        detail: "The manager was right. Takings halve once students leave in May.",
    },
    solution: [tick("Quarters"), tick("Revenue"), ...filterTo("Store", "Campus"), pick(campus)],
};

const weeks: ChoiceStep = {
    format: "choice",
    title: "Group by week",
    cols: 1,
    task: "You have daily dates and want weekly totals. The Group dialog lists Seconds, Minutes, Hours, Days, Months, Quarters and Years.",
    question: "How do you get weeks?",
    options: [
        {
            label: "Pick Days and set the number of days to 7",
            why: "Groups of seven days are weeks. Set Starting at to a Monday so each week starts on one.",
        },
        {
            label: "Pick Months and divide by four",
            why: "Months aren't four weeks long, and the dialog has no way to divide them.",
        },
        {
            label: "You can't, PivotTables don't do weeks",
            why: "They do, through Days. Seven days at a time is a week.",
        },
    ],
    answer: 0,
    explain:
        "Days with a count of 7 groups the dates into weeks from the Starting at date. The number of days only works when Days is the only thing picked.",
    hints: ["A week is a number of days."],
    solution: [{ do: "press", key: "1" }],
};

export default defineExercise({
    slug: "grouping-dates",
    title: "Grouping dates",
    description: "Months and quarters from dated rows.",
    level: "starter",
    minutes: 6,
    icon: "calendar-range",
    access: "pro",
    format: "pivot",
    steps: [group, months, quarters, weeks],
});
