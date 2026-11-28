// Local demo data: one account with two badges and one exercise still open. Safe to run again.
import { eq } from "drizzle-orm";
import { createDb } from "./index";
import { progress, users } from "./schema";
import { DEMO_HANDLE, DEMO_ID, DEMO_PROGRESS } from "./seed-data";

const { db, close } = createDb();

try {
    await db.transaction(async (tx) => {
        await tx
            .insert(users)
            .values({ id: DEMO_ID, handle: DEMO_HANDLE })
            .onConflictDoUpdate({ target: users.id, set: { handle: DEMO_HANDLE } });
        await tx.delete(progress).where(eq(progress.userId, DEMO_ID));

        const ago = (ms: number) => new Date(Date.now() - ms);
        await tx.insert(progress).values(
            DEMO_PROGRESS.map((p) => ({
                userId: DEMO_ID,
                exerciseId: p.exerciseId,
                openedAt: ago(p.openedAgo),
                finishedAt: p.finishedAgo === null ? null : ago(p.finishedAgo),
            })),
        );
    });
    process.stdout.write("Seeded the demo account (handle demo).\n");
} finally {
    await close();
}
