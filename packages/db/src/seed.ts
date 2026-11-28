// Local demo data: one account with two badges and one exercise still open. Safe to run again.
import { eq } from "drizzle-orm";
import { createDb } from "./index";
import { progress, users } from "./schema";

const DEMO_ID = "seed-demo";
const day = 86_400_000;

const { db, close } = createDb();

try {
    await db.transaction(async (tx) => {
        await tx
            .insert(users)
            .values({ id: DEMO_ID, handle: "demo" })
            .onConflictDoUpdate({ target: users.id, set: { handle: "demo" } });
        await tx.delete(progress).where(eq(progress.userId, DEMO_ID));

        const ago = (ms: number) => new Date(Date.now() - ms);
        await tx.insert(progress).values([
            {
                userId: DEMO_ID,
                exerciseId: "formulas/lock-it-with-dollar",
                openedAt: ago(day),
                finishedAt: ago(3 * day),
            },
            {
                userId: DEMO_ID,
                exerciseId: "grid-basics/move-around",
                openedAt: ago(2 * day),
                finishedAt: ago(2 * day),
            },
            {
                userId: DEMO_ID,
                exerciseId: "formulas/sum-a-column",
                openedAt: ago(60_000),
                finishedAt: null,
            },
        ]);
    });
    process.stdout.write("Seeded the demo account (handle demo).\n");
} finally {
    await close();
}
