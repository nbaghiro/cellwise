// Sets an account's stored state wholesale: its row's fields and its progress, with the times
// given. Seed scripts use it to put an account into a known state; the API never does, since it
// writes progress one open or finish at a time through mergeProgress.
import { and, eq, ne } from "drizzle-orm";
import type { Db } from "./index";
import { progress, users } from "./schema";
import type { NewUserRow } from "./schema";

export interface AccountState {
    readonly handle: string | null;
    readonly keyboard: "mac" | "windows";
    readonly trialStartedAt: Date | null;
    readonly proUntil: Date | null;
    readonly stripeCustomerId: string | null;
    readonly createdAt: Date;
    readonly progress: readonly {
        readonly exerciseId: string;
        readonly openedAt: Date;
        readonly finishedAt: Date | null;
    }[];
}

/** The account holding a handle, other than `id`, or null when it's free. */
export async function handleHolder(db: Db, handle: string, id: string): Promise<string | null> {
    const [row] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.handle, handle), ne(users.id, id)));
    return row?.id ?? null;
}

/** Makes the account's row and progress exactly `state`, in one transaction. */
export async function replaceAccount(db: Db, id: string, state: AccountState): Promise<void> {
    const fields: Omit<NewUserRow, "id"> = {
        handle: state.handle,
        keyboard: state.keyboard,
        trialStartedAt: state.trialStartedAt,
        proUntil: state.proUntil,
        stripeCustomerId: state.stripeCustomerId,
        createdAt: state.createdAt,
    };
    await db.transaction(async (tx) => {
        await tx
            .insert(users)
            .values({ id, ...fields })
            .onConflictDoUpdate({ target: users.id, set: fields });
        await tx.delete(progress).where(eq(progress.userId, id));
        if (state.progress.length > 0)
            await tx.insert(progress).values(state.progress.map((p) => ({ userId: id, ...p })));
    });
}
