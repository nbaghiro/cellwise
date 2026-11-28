import type { ApiError, ErrorCode, ErrorIssue } from "@cellwise/contract";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

/** Throw from a handler to answer with a JSON error. */
export class ApiFailure extends Error {
    readonly status: ContentfulStatusCode;
    readonly code: ErrorCode;
    readonly issues: ErrorIssue[] | undefined;

    constructor(status: ContentfulStatusCode, code: ErrorCode, issues?: ErrorIssue[]) {
        super(code);
        this.name = "ApiFailure";
        this.status = status;
        this.code = code;
        this.issues = issues;
    }
}

export function errorBody(code: ErrorCode, issues?: ErrorIssue[]): ApiError {
    return issues ? { error: code, issues } : { error: code };
}

const CODE_BY_STATUS: Partial<Record<number, ErrorCode>> = {
    400: "invalid",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    413: "payload_too_large",
    422: "check_failed",
    429: "rate_limited",
    501: "not_implemented",
};

/** Maps anything thrown to a status and body. Unknown errors become a bare 500. */
export function toFailure(err: unknown): ApiFailure | null {
    if (err instanceof ApiFailure) return err;
    if (err instanceof HTTPException) {
        const status = err.status;
        const code = CODE_BY_STATUS[status] ?? (status < 500 ? "invalid" : "server");
        return new ApiFailure(status, code);
    }
    return null;
}

export function sendFailure(c: Context, failure: ApiFailure) {
    return c.json(errorBody(failure.code, failure.issues), failure.status);
}

export function issuesOf(error: z.ZodError): ErrorIssue[] {
    return error.issues.map((issue) => ({
        path: issue.path.map((p) => (typeof p === "symbol" ? String(p) : p)),
        message: issue.message,
    }));
}

/** Reads and validates a JSON body, throwing a 400 `invalid` with the zod issues. */
export async function readJson<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
    let body: unknown;
    try {
        body = await c.req.json();
    } catch {
        throw new ApiFailure(400, "invalid", [{ path: [], message: "Body is not valid JSON." }]);
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiFailure(400, "invalid", issuesOf(parsed.error));
    return parsed.data;
}

export const notImplemented = (c: Context) =>
    sendFailure(c, new ApiFailure(501, "not_implemented"));
