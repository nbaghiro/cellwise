import type { ChartStep } from "@cellwise/exercises/formats/chart";
import { defineExercise } from "../../schema";
import { pickChart } from "./data";

const regions: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Compare regions",
    task: "Sales are in for the quarter. The team wants to see which region sold most.",
    question: "Which of four regions sold the most this quarter?",
    preview: [
        ["Region", "Sales"],
        ["North", "$48,200"],
        ["South", "$61,900"],
        ["East", "$39,400"],
        ["West", "$55,100"],
    ],
    answer: "column",
    why: {
        lead: "Column.",
        detail: "Four categories side by side, all measured from zero, so the tallest column is the answer.",
    },
    wrong: {
        line: {
            lead: "A line joins the points as if one region led to the next.",
            detail: "Regions have no order, so there's no trend to follow.",
        },
        pie: {
            lead: "A pie shows shares of a total.",
            detail: "Four slices of similar size are hard to rank by eye.",
        },
        scatter: {
            lead: "Scatter plots one number against another.",
            detail: "Here there's one number per region.",
        },
        bar: {
            lead: "Bars would work, but they suit long names or a ranked list.",
            detail: "With four short region names, columns read naturally left to right.",
        },
    },
    hints: [
        "There are four categories and one number for each.",
        "The question compares sizes. Which chart puts bars side by side from the same baseline?",
    ],
    solution: [pickChart("column")],
};

const budget: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Show the split",
    task: "A charity's spending for the year comes to one total. The board wants to see how it divides.",
    question: "How was this year's $200,000 split between programmes, fundraising and admin?",
    preview: [
        ["Area", "Spent"],
        ["Programmes", "$150,000"],
        ["Fundraising", "$30,000"],
        ["Admin", "$20,000"],
    ],
    answer: "pie",
    why: {
        lead: "Pie.",
        detail: "Three parts that add up to one total, and one part is clearly the largest. That's the case a pie handles well.",
    },
    wrong: {
        column: {
            lead: "Columns compare the sizes, but they hide that the parts make one whole.",
            detail: "The question is about the split of a total.",
        },
        line: {
            lead: "A line shows change over time.",
            detail: "These are three parts of one year, with no order between them.",
        },
        scatter: {
            lead: "Scatter needs two measurements for each item.",
            detail: "Each area has one amount.",
        },
        bar: {
            lead: "Bars rank the parts, but the reader loses the sense of one total.",
            detail: "With three parts, a pie shows the split directly.",
        },
    },
    hints: [
        "The three amounts add up to the $200,000 total.",
        "The question is about parts of one whole.",
    ],
    solution: [pickChart("pie")],
};

const adSpend: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Look for a link",
    task: "You have 20 weeks of ad spend and sales. Your manager asks whether weeks with more spend had more sales.",
    question: "Do weeks with higher ad spend have higher sales?",
    preview: [
        ["Week", "Ad spend", "Sales"],
        ["1", "$400", "$9,800"],
        ["2", "$650", "$12,100"],
        ["…", "…", "…"],
        ["20", "$520", "$10,900"],
    ],
    answer: "scatter",
    why: {
        lead: "Scatter.",
        detail: "Each week becomes one point, spend across and sales up. If the points rise from left to right, the two move together.",
    },
    wrong: {
        column: {
            lead: "Columns compare one number across categories.",
            detail: "The question pairs two numbers for every week.",
        },
        line: {
            lead: "A line by week shows each measure over time.",
            detail: "It doesn't show whether high spend and high sales happen in the same weeks.",
        },
        pie: {
            lead: "A pie shows shares of one total.",
            detail: "Neither spend nor sales is being split into parts here.",
        },
        bar: {
            lead: "Bars rank categories.",
            detail: "This question is about how two numbers relate.",
        },
    },
    hints: [
        "There are two numbers for every week, and the question asks how they relate.",
        "Which chart puts one number across and the other up?",
    ],
    solution: [pickChart("scatter")],
};

const survey: ChartStep = {
    format: "chart",
    mode: "pick",
    title: "Rank long names",
    task: "A survey asked staff which of eight changes they want most. Each answer is a full sentence.",
    question: "Which changes did staff vote for most, from the top down?",
    preview: [
        ["Change", "Votes"],
        ["More flexible start and finish times", "142"],
        ["A quieter space for focused work", "118"],
        ["…", "…"],
        ["Fewer recurring meetings", "37"],
    ],
    answer: "bar",
    why: {
        lead: "Bar.",
        detail: "Horizontal bars give long labels room to read in full, and sorted from the top they show the ranking at once.",
    },
    wrong: {
        column: {
            lead: "Eight long labels under columns get squeezed or turned on their side.",
            detail: "Bars give each label a full line.",
        },
        line: {
            lead: "A line suggests the answers follow on from each other.",
            detail: "They're separate choices with no order.",
        },
        pie: {
            lead: "Eight slices are too many to compare.",
            detail: "And staff could vote more than once, so the votes aren't parts of one total.",
        },
        scatter: {
            lead: "Scatter needs two numbers for each item.",
            detail: "Each change has one vote count.",
        },
    },
    hints: [
        "The labels are long, and the question asks for a ranking.",
        "Which chart lays the labels out on their own lines?",
    ],
    solution: [pickChart("bar")],
};

export default defineExercise({
    slug: "choosing-a-chart",
    title: "Choosing a chart",
    description: "Match the chart to the question.",
    level: "starter",
    minutes: 5,
    icon: "chart-pie",
    access: "free",
    format: "chart",
    steps: [regions, budget, adSpend, survey],
});
