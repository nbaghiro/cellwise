import { FormatRegistry } from "@cellwise/exercises";
import { describe, expect, it } from "vitest";
import { FORMAT_INFO } from "./formats";

const registry = FormatRegistry.fromModules(
    import.meta.glob("../../../../packages/exercises/src/formats/*.ts", { eager: true }),
);

describe("FORMAT_INFO", () => {
    it("has every format's label and icon", () => {
        const fromDefinitions = Object.fromEntries(
            registry.list().map((f) => [f.id, { label: f.label, icon: f.icon }]),
        );
        expect(FORMAT_INFO).toEqual(fromDefinitions);
    });
});
