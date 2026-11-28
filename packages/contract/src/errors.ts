import { z } from "zod";

export const ErrorCode = z.enum([
    "invalid",
    "unauthorized",
    "forbidden",
    "plan_required",
    "not_found",
    "method_not_allowed",
    "conflict",
    "payload_too_large",
    "check_failed",
    "rate_limited",
    "server",
    "not_implemented",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export const ErrorIssue = z.object({
    path: z.array(z.union([z.string(), z.number()])),
    message: z.string(),
});
export type ErrorIssue = z.infer<typeof ErrorIssue>;

/** Every error the API sends. `issues` comes only with `invalid`. */
export const ApiError = z.object({
    error: ErrorCode,
    issues: z.array(ErrorIssue).optional(),
});
export type ApiError = z.infer<typeof ApiError>;
