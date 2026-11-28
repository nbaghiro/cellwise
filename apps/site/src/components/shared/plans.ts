import { APP } from "../../links";
import { COURSES, UNITS } from "../../content";

// Plans and questions for the home page's pricing section and the pricing page. The home page has
// the short copy from the approved page; the pricing page adds Monthly and Yearly.

export type PlanId = "free" | "pro" | "teams";
export type Interval = "monthly" | "yearly";

export interface Price {
    amount: string;
    per: string;
}

export interface Plan {
    id: PlanId;
    name: string;
    blurb: string;
    features: string[];
    cta: string;
    highlight: boolean;
    /** Prices by interval; Free has the same price on both. */
    price: Record<Interval, Price>;
    href: Record<Interval, string>;
}

const proHref = (interval: Interval) => `${APP.signIn}?plan=pro&interval=${interval}`;
const teamsHref = "/teams";
const free = (per = ""): Record<Interval, Price> => ({
    monthly: { amount: "$0", per },
    yearly: { amount: "$0", per },
});
const same = (href: string): Record<Interval, string> => ({ monthly: href, yearly: href });

const scope = `All ${String(UNITS.length)} units and ${String(COURSES.length)} courses`;

export const HOME_PLANS: Plan[] = [
    {
        id: "free",
        name: "Free",
        blurb: "The Excel starter course and the first exercise of every unit.",
        features: [
            "Grid basics and Formatting in full",
            "One exercise from every other unit",
            "Badges for everything you finish",
        ],
        cta: "Start for free",
        highlight: false,
        price: free(),
        href: same(APP.library),
    },
    {
        id: "pro",
        name: "Pro",
        blurb: "Every exercise in every unit. Try it free for 14 days.",
        features: [scope, "Every exercise format, including cases", "Mac and Windows shortcuts"],
        cta: "Try Pro free for 14 days",
        highlight: true,
        price: {
            monthly: { amount: "$12", per: "a month" },
            yearly: { amount: "$9", per: "a month, billed yearly" },
        },
        href: { monthly: proHref("monthly"), yearly: proHref("yearly") },
    },
    {
        id: "teams",
        name: "Teams",
        blurb: "Pro for each person, plus tools for a class or team.",
        features: [
            "A class view of badges by unit",
            "Exercise sets with optional due dates",
            "Free for verified schools",
        ],
        cta: "Set up a class",
        highlight: false,
        price: {
            monthly: { amount: "$15", per: "a person a month" },
            yearly: { amount: "$12", per: "a person a month, billed yearly" },
        },
        href: same(teamsHref),
    },
];

export const PAGE_PLANS: Plan[] = [
    {
        id: "free",
        name: "Free",
        blurb: "Start here and see if it suits you.",
        features: [
            "The Excel starter course: Grid basics and Formatting",
            "The first exercise of every unit",
            "Badges for everything you finish",
            "The function reference",
        ],
        cta: "Start for free",
        highlight: false,
        price: free(),
        href: same(APP.library),
    },
    {
        id: "pro",
        name: "Pro",
        blurb: "Every exercise in every unit and course.",
        features: [
            scope,
            "Every exercise format, including cases",
            "Your full badge collection on your profile",
            "Mac and Windows shortcuts",
        ],
        cta: "Try Pro free for 14 days",
        highlight: true,
        price: {
            monthly: { amount: "$12", per: "per month" },
            yearly: { amount: "$9", per: "per month, billed yearly" },
        },
        href: { monthly: proHref("monthly"), yearly: proHref("yearly") },
    },
    {
        id: "teams",
        name: "Teams",
        blurb: "For classes and teams.",
        features: [
            "Everything in Pro for each person",
            "A class view of badges by unit",
            "Exercise sets with links and optional due dates",
            "Free for verified schools",
        ],
        cta: "Set up a class",
        highlight: false,
        price: {
            monthly: { amount: "$15", per: "per person per month" },
            yearly: { amount: "$12", per: "per person per month, billed yearly" },
        },
        href: same(teamsHref),
    },
];

export type Question = [question: string, answer: string];

export const HOME_QUESTIONS: Question[] = [
    [
        "Do I have to follow a course?",
        "No. Courses are suggested groups of units. You can open any exercise your plan includes, in any order.",
    ],
    [
        "How is my answer checked?",
        "Your formula is run again with different inputs. If the result follows the inputs, it passes, whichever correct method you used.",
    ],
    [
        "Does it work on Windows and Mac?",
        "Yes. Shortcuts and hints follow the keyboard you choose.",
    ],
    ["What happens to my badges if I stop paying?", "You keep every badge you've earned."],
];

export const PAGE_QUESTIONS: Question[] = [
    [
        "What happens to my badges if I stop paying?",
        "You keep every badge you've earned. Pro exercises you haven't finished go back to read-only.",
    ],
    [
        "Do I have to follow a course?",
        "No. Courses are suggested groups of units. You can open any exercise your plan includes, in any order.",
    ],
    [
        "Does it work on Windows and Mac?",
        "Yes. Shortcuts and hints follow the keyboard you choose in settings.",
    ],
];
