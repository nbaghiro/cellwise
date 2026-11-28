import type { Locator, Page } from "@playwright/test";

type Scope = Page | Locator;

/** The element with this test id inside the scope. */
export function tid(scope: Scope, id: string): Locator {
    return scope.getByTestId(id);
}

/** CSS selector for a test id, optionally narrowed by one data attribute. */
export function selector(id: string, attr?: string, value?: string): string {
    const base = `[data-testid=${JSON.stringify(id)}]`;
    return attr === undefined ? base : `${base}[${attr}=${JSON.stringify(value ?? "")}]`;
}

/** One item in a list that shares a test id, picked by a data attribute from ATTR. */
export function item(scope: Scope, id: string, attr: string, value: string): Locator {
    return scope.locator(selector(id, attr, value));
}
