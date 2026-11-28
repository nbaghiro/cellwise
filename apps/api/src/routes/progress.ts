import { Hono } from "hono";
import { notImplemented } from "../errors";

/** Starts, completions and the merge of browser progress. */
export const progress = new Hono().all("*", notImplemented);
