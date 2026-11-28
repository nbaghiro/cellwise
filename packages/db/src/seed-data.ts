// The demo account's progress, kept apart from the seed script so a test can check the ids.
const day = 86_400_000;

export const DEMO_ID = "seed-demo";
export const DEMO_HANDLE = "demo";

/** Two finished exercises and one still open, with times as milliseconds before now. */
export const DEMO_PROGRESS: readonly {
    readonly exerciseId: string;
    readonly openedAgo: number;
    readonly finishedAgo: number | null;
}[] = [
    { exerciseId: "formulas/lock-it-with-dollar", openedAgo: 3 * day, finishedAgo: 3 * day },
    { exerciseId: "formulas/order-of-operations", openedAgo: 2 * day, finishedAgo: 2 * day },
    { exerciseId: "formulas/mixed-references", openedAgo: 60_000, finishedAgo: null },
];
