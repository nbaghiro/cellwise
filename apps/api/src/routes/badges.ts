import { Hono } from "hono";
import { notImplemented } from "../errors";

/** Badges derived from completions. */
export const badges = new Hono().all("*", notImplemented);
