// A machine-wide lock for full e2e runs, so two checkouts never run the whole suite at once. The
// lock is a file in the OS temp folder holding the owner's pid and that process's start time; a
// lock whose process has gone, or whose pid now belongs to a process started later, is stale and
// gets cleared.

import { execFileSync } from "node:child_process";
import {
    closeSync,
    linkSync,
    openSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const LOCK_PATH = join(tmpdir(), "cellwise-e2e-full.lock");

export interface LockOwner {
    readonly pid: number;
    readonly cwd: string;
    readonly started: string;
    /** When the process with this pid started, as `ps` prints it, to tell a reused pid apart. */
    readonly lstart?: string;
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

/** When a process started, as `ps` prints it, or undefined when `ps` can't say. */
export function startOf(pid: number): string | undefined {
    try {
        const out = execFileSync("ps", ["-o", "lstart=", "-p", String(pid)], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        return out || undefined;
    } catch {
        return undefined;
    }
}

/** True while the lock's owner is still running: its pid is alive and started when it says. */
export function ownerAlive(owner: LockOwner): boolean {
    if (!isAlive(owner.pid)) return false;
    if (owner.lstart === undefined) return true;
    const now = startOf(owner.pid);
    return now === undefined || now === owner.lstart;
}

const sameOwner = (a: LockOwner | null, b: LockOwner | null) =>
    a?.pid === b?.pid && a?.lstart === b?.lstart && a?.started === b?.started;

/**
 * Clears a stale lock without racing another waiter: the file is moved aside atomically, and
 * deleted only if it is still the stale one. A fresh lock moved by mistake goes back.
 */
function clearStale(path: string, stale: LockOwner | null): void {
    const aside = `${path}.${String(process.pid)}.${String(Date.now())}`;
    try {
        renameSync(path, aside);
    } catch {
        return;
    }
    if (!sameOwner(readOwner(aside), stale)) {
        try {
            linkSync(aside, path);
        } catch {
            // Another run took the lock meanwhile; it keeps it.
        }
    }
    rmSync(aside, { force: true });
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
        if (owner && ownerAlive(owner)) return owner;
        // A file that doesn't parse may still be being written; it's stale after a few seconds.
        if (!owner && ageOf(path) < 10_000) return { ...me, pid: 0, cwd: "unknown" };
        clearStale(path, owner);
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

/**
 * Waits for the lock, saying who holds it, and frees it when this process exits. The caller runs
 * Playwright through `playwright()`, which passes a signal on to it and returns once it has
 * stopped, so the lock is freed only after the run it guards.
 */
export async function acquireFullSuiteLock(path: string = LOCK_PATH): Promise<void> {
    const lstart = startOf(process.pid);
    const me: LockOwner = {
        pid: process.pid,
        cwd: process.cwd(),
        started: new Date().toISOString(),
        ...(lstart ? { lstart } : {}),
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
            process.stdout.write(`The lock is ${path}. Delete it if that run is stuck.\n`);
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
}
