import { Hono } from "hono";
import { notImplemented } from "../errors";

/** Courses, units and exercise outlines. */
export const catalog = new Hono().all("*", notImplemented);
