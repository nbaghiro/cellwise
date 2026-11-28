// The API client. Every call goes to /api/v1 on the app's own origin (Vite proxies it in dev),
// sends the session cookie, and checks the response against the shared contract.
import { ExerciseSchema } from "@cellwise/content/catalog-outline";
import {
    ApiError as ApiErrorBody,
    Badges,
    BillingRedirect,
    ProgressRecord,
    User,
} from "@cellwise/contract";
import type {
    BillingInterval,
    ErrorCode,
    ErrorIssue,
    ExerciseProgress,
    Keyboard,
} from "@cellwise/contract";

export const API_BASE = "/api/v1";

/** A failed call: the API's error code, or "network" when no response came back. */
export class ApiError extends Error {
    readonly status: number;
    readonly code: ErrorCode | "network" | "unexpected";
    readonly issues: readonly ErrorIssue[];

    constructor(status: number, code: ApiError["code"], issues: readonly ErrorIssue[] = []) {
        super(`${code} (${String(status)})`);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.issues = issues;
    }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

interface Schema<T> {
    parse(value: unknown): T;
}

export interface RequestOptions<T> {
    readonly method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    readonly body?: unknown;
    /** Checks the response. Without one the body is ignored. */
    readonly schema?: Schema<T>;
    readonly signal?: AbortSignal;
}

/** One call to the API. Throws ApiError on a non-2xx answer or a network failure. */
export async function request<T = undefined>(
    path: string,
    options: RequestOptions<T> = {},
): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const init: RequestInit = { method: options.method ?? "GET", credentials: "include", headers };
    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(options.body);
    }
    if (options.signal) init.signal = options.signal;
    let res: Response;
    try {
        res = await fetch(`${API_BASE}${path}`, init);
    } catch {
        throw new ApiError(0, "network");
    }
    const text = await res.text();
    let json: unknown = null;
    if (text) {
        try {
            json = JSON.parse(text);
        } catch {
            json = null;
        }
    }
    if (!res.ok) {
        const body = ApiErrorBody.safeParse(json);
        if (body.success) throw new ApiError(res.status, body.data.error, body.data.issues ?? []);
        throw new ApiError(res.status, "unexpected");
    }
    if (!options.schema) return undefined as T;
    try {
        return options.schema.parse(json);
    } catch {
        throw new ApiError(res.status, "unexpected");
    }
}

export interface MeChange {
    readonly name?: string;
    readonly keyboard?: Keyboard;
    readonly handle?: string | null;
}

/** The calls the app makes, by area. */
export const api = {
    exercises: {
        /** The whole exercise. Pro ones answer 403 plan_required unless the plan opens them. */
        get: (id: string) => request(`/exercises/${id}`, { schema: ExerciseSchema }),
        /** The read-only view: one step's task and starting sheet. */
        preview: (id: string) => request(`/exercises/${id}/preview`, { schema: ExerciseSchema }),
    },
    me: {
        get: () => request("/me", { schema: User }),
        update: (change: MeChange) =>
            request("/me", { method: "PATCH", body: change, schema: User }),
        remove: () => request("/me", { method: "DELETE" }),
    },
    progress: {
        list: () => request("/progress", { schema: ProgressRecord }),
        start: (exerciseId: string) =>
            request("/progress/starts", { method: "POST", body: { exerciseId } }),
        finish: (exerciseId: string) =>
            request("/progress/completions", { method: "POST", body: { exerciseId } }),
        /** Sends the browser's progress on sign-in and answers with the merged record. */
        merge: (records: readonly ExerciseProgress[]) =>
            request("/progress/merge", { method: "POST", body: records, schema: ProgressRecord }),
    },
    badges: {
        list: () => request("/badges", { schema: Badges }),
    },
    billing: {
        checkout: (interval: BillingInterval) =>
            request("/billing/checkout", {
                method: "POST",
                body: { interval },
                schema: BillingRedirect,
            }),
        portal: () => request("/billing/portal", { method: "POST", schema: BillingRedirect }),
        /** Starts the 14-day trial; read the account again for its end date. */
        startTrial: () => request("/billing/trial", { method: "POST" }),
    },
} as const;
