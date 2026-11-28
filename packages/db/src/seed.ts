// Local demo data: one account with a start and a few completions. Safe to run again.
import { eq } from "drizzle-orm";
import { createDb } from "./index";
import { exerciseCompletions, exerciseStarts, users } from "./schema";

const DEMO_AUTH_ID = "seed-demo";
const CONTENT_VERSION = "seed";
const day = 86_400_000;

const { db, close } = createDb();

try {
    await db.transaction(async (tx) => {
        const [user] = await tx
            .insert(users)
            .values({
                authId: DEMO_AUTH_ID,
                name: "Demo learner",
                handle: "demo",
                publicProfile: true,
            })
            .onConflictDoUpdate({ target: users.authId, set: { name: "Demo learner" } })
            .returning({ id: users.id });
        if (!user) throw new Error("The demo account wasn't written.");

        await tx.delete(exerciseStarts).where(eq(exerciseStarts.userId, user.id));
        await tx.delete(exerciseCompletions).where(eq(exerciseCompletions.userId, user.id));

        const now = Date.now();
        await tx.insert(exerciseCompletions).values([
            {
                userId: user.id,
                exerciseId: "formulas/lock-it-with-dollar",
                contentVersion: CONTENT_VERSION,
                finishedAt: new Date(now - 3 * day),
                hintsUsed: 1,
                seconds: 140,
                firstTry: false,
            },
            {
                userId: user.id,
                exerciseId: "formulas/lock-it-with-dollar",
                contentVersion: CONTENT_VERSION,
                finishedAt: new Date(now - day),
                hintsUsed: 0,
                seconds: 55,
                firstTry: true,
            },
            {
                userId: user.id,
                exerciseId: "grid-basics/move-around",
                contentVersion: CONTENT_VERSION,
                finishedAt: new Date(now - 2 * day),
                hintsUsed: 0,
                seconds: 90,
                firstTry: true,
            },
        ]);
        await tx.insert(exerciseStarts).values({
            userId: user.id,
            exerciseId: "formulas/sum-a-column",
            startedAt: new Date(now - 60_000),
        });
    });
    process.stdout.write("Seeded the demo account (handle demo).\n");
} finally {
    await close();
}
