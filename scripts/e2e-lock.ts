// A machine-wide lock for full e2e runs, so two checkouts never run the whole suite at once. The
// lock is a file in the OS temp folder holding the owner's pid; a lock whose pid is gone is stale
// and gets cleared.

import { closeSync, openSync, readFileSync, rmSync, statSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const LOCK_PATH = join(tmpdir(), "cellwise-e2e-full.lock");

export interface LockOwner {
    readonly pid: number;
    readonly cwd: string;
    readonly started: string;
}

export function readOwner(path: string): LockOwner | null {
    try {
        const owner = JSON.parse(readFileSync(path, "utf8")) as Partial<LockOwner>;
        return typeof owner.pid === "number" ? (owner as LockOwner) : null;
    } catch {
        return null;
    }
}

/** True while a process with this pid exists, including one owned by another user. */
export function isAlive(pid: number): boolean {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return (error as NodeJS.ErrnoException).code === "EPERM";
    }
}

/** Takes the lock if it's free or stale. Returns the live owner when it isn't. */
export function tryLock(path: string, me: LockOwner): LockOwner | null {
    for (;;) {
        try {
            const fd = openSync(path, "wx");
            writeSync(fd, JSON.stringify(me));
            closeSync(fd);
            return null;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        }
        const owner = readOwner(path);
        if (owner && isAlive(owner.pid)) return owner;
        // A file that doesn't parse may still be being written; it's stale after a few seconds.
        if (!owner && ageOf(path) < 10_000) return { ...me, pid: 0, cwd: "unknown" };
        // Clear it only if no one else has cleared and retaken it meanwhile.
        if (readOwner(path)?.pid === owner?.pid) rmSync(path, { force: true });
    }
}

function ageOf(path: string): number {
    try {
        return Date.now() - statSync(path).mtimeMs;
    } catch {
        return Infinity;
    }
}

export function releaseLock(path: string, pid: number = process.pid): void {
    if (readOwner(path)?.pid === pid) rmSync(path, { force: true });
}

const describeOwner = (o: LockOwner) => `pid ${String(o.pid)} in ${o.cwd}, since ${o.started}`;

/** Waits for the lock, saying who holds it, and frees it when this process exits. */
export async function acquireFullSuiteLock(path: string = LOCK_PATH): Promise<void> {
    const me: LockOwner = {
        pid: process.pid,
        cwd: process.cwd(),
        started: new Date().toISOString(),
    };
    let told = "";
    let waitedFrom: number | null = null;
    for (;;) {
        const owner = tryLock(path, me);
        if (!owner) break;
        const line = describeOwner(owner);
        waitedFrom ??= Date.now();
        if (line !== told) {
            process.stdout.write(`Waiting for another full e2e run to finish: ${line}.\n`);
            process.stdout.write(`The lock is ${path}.\n`);
            told = line;
        }
        await new Promise((done) => setTimeout(done, 5000));
    }
    if (waitedFrom !== null) {
        const seconds = Math.round((Date.now() - waitedFrom) / 1000);
        process.stdout.write(`Took the full e2e lock after waiting ${String(seconds)}s.\n`);
    }
    process.once("exit", () => {
        releaseLock(path);
    });
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
        process.once(signal, () => {
            releaseLock(path);
            process.exit(130);
        });
}
