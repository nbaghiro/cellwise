// Formats are found, not listed. A consumer globs src/formats/*.ts and hands the result here, so
// adding a format is adding a file: Vite's import.meta.glob in the app (lazy, one chunk per
// format), or an eager glob in Vitest. Code that knows which format it needs, such as an exercise
// in content, imports the format's file directly.
import { isFormatDefinition } from "./format";
import type { FormatDefinition } from "./format";

/** "…/formats/exam-task.ts" → "exam-task". */
export function formatIdFromPath(path: string): string {
    const file = path.slice(path.lastIndexOf("/") + 1);
    return file.replace(/\.[^.]+$/, "");
}

function definitionOf(path: string, mod: unknown): FormatDefinition {
    const def = typeof mod === "object" && mod !== null && "default" in mod ? mod.default : null;
    if (!isFormatDefinition(def)) throw new Error(`${path} doesn't export a format by default`);
    if (def.id !== formatIdFromPath(path))
        throw new Error(`${path} exports the format "${def.id}"; the file name must match its id`);
    return def;
}

export class FormatRegistry {
    private readonly byId = new Map<string, FormatDefinition>();

    register(def: FormatDefinition): void {
        if (this.byId.has(def.id)) throw new Error(`The format "${def.id}" is registered twice`);
        this.byId.set(def.id, def);
    }

    get(id: string): FormatDefinition | undefined {
        return this.byId.get(id);
    }

    has(id: string): boolean {
        return this.byId.has(id);
    }

    ids(): string[] {
        return [...this.byId.keys()].sort();
    }

    list(): FormatDefinition[] {
        return this.ids().flatMap((id) => this.byId.get(id) ?? []);
    }

    /** From an eager glob: { "./formats/guided.ts": module, ... }. */
    static fromModules(modules: Readonly<Record<string, unknown>>): FormatRegistry {
        const registry = new FormatRegistry();
        for (const [path, mod] of Object.entries(modules))
            registry.register(definitionOf(path, mod));
        return registry;
    }
}

/** From a lazy glob: { "./formats/guided.ts": () => import(...), ... }. Loads each on first use. */
export class FormatLoader {
    private readonly loaders = new Map<string, () => Promise<unknown>>();
    private readonly loaded = new Map<string, Promise<FormatDefinition>>();

    constructor(modules: Readonly<Record<string, () => Promise<unknown>>>) {
        for (const [path, load] of Object.entries(modules))
            this.loaders.set(formatIdFromPath(path), load);
    }

    ids(): string[] {
        return [...this.loaders.keys()].sort();
    }

    has(id: string): boolean {
        return this.loaders.has(id);
    }

    /** The format, or null when no file has that id. */
    async load(id: string): Promise<FormatDefinition | null> {
        const load = this.loaders.get(id);
        if (!load) return null;
        let pending = this.loaded.get(id);
        if (!pending) {
            pending = load().then((mod) => definitionOf(id, mod));
            this.loaded.set(id, pending);
        }
        return pending;
    }

    /** Every format a list of ids needs, as a registry, such as all the formats in a case. */
    async registry(ids: Iterable<string>): Promise<FormatRegistry> {
        const registry = new FormatRegistry();
        for (const id of new Set(ids)) {
            const def = await this.load(id);
            if (def) registry.register(def);
        }
        return registry;
    }
}
