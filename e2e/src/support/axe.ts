import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export interface AxeOptions {
    /** CSS selectors to scan instead of the whole page. */
    include?: string[];
    /** CSS selectors to leave out, such as decorative canvases. */
    exclude?: string[];
    /** Rule ids to skip. Each one needs a reason in the calling test. */
    disableRules?: string[];
}

type Violations = Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"];

export async function axeViolations(page: Page, options: AxeOptions = {}): Promise<Violations> {
    let builder = new AxeBuilder({ page }).withTags(AXE_TAGS);
    for (const css of options.include ?? []) builder = builder.include(css);
    for (const css of options.exclude ?? []) builder = builder.exclude(css);
    if (options.disableRules?.length) builder = builder.disableRules(options.disableRules);
    return (await builder.analyze()).violations;
}

function describe(violations: Violations): string[] {
    return violations.map((v) => {
        const targets = v.nodes.map((node) => node.target.join(" ")).slice(0, 5);
        return `${v.id} (${v.impact ?? "unknown"}): ${v.help} at ${targets.join(", ")}`;
    });
}

/** Fails with a readable list when axe finds any WCAG 2.2 AA violation on the page. */
export async function expectNoAxeViolations(page: Page, options: AxeOptions = {}): Promise<void> {
    const violations = await axeViolations(page, options);
    expect(describe(violations), "axe violations").toEqual([]);
}
