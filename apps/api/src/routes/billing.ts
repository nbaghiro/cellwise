import { Hono } from "hono";
import { notImplemented } from "../errors";

/** Checkout, the customer portal and the Stripe webhook. */
export const billing = new Hono().all("*", notImplemented);
