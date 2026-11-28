import { readFileSync } from "node:fs";
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import astro from "eslint-plugin-astro";
import solid from "eslint-plugin-solid/configs/typescript";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

// What each workspace may import, for feedback in the editor. scripts/check-boundaries.ts is the
// authority and covers more: relative paths, npm packages, Node builtins and tsconfig settings.
const boundaries = JSON.parse(readFileSync(new URL("./boundaries.json", import.meta.url), "utf8"));
const nameOf = (dir) => `@cellwise/${dir.split("/").at(-1)}`;
const packageOf = (entry) => entry.split("/").slice(0, 2).join("/");
const everyone = Object.keys(boundaries).map(nameOf);
const message = "This workspace may not import that package. See boundaries.json.";
const reach = Object.entries(boundaries).map(([dir, rule]) => {
    const denied = everyone.filter((name) => !rule.internal.includes(name));
    // A subpath entry such as "@cellwise/grid/model" allows only that subpath of the package.
    const subpathsOf = (name) =>
        rule.internal.filter((entry) => packageOf(entry) === name && entry !== name);
    const limited = denied.filter((name) => subpathsOf(name).length > 0);
    return {
        files: [`${dir}/**/*.{ts,tsx,astro}`],
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    paths: limited.map((name) => ({ name, message })),
                    patterns: [
                        {
                            group: denied
                                .filter((name) => !limited.includes(name))
                                .flatMap((name) => [name, `${name}/*`]),
                            message,
                        },
                        ...limited.map((name) => ({
                            group: [`${name}/*`, ...subpathsOf(name).map((entry) => `!${entry}`)],
                            message,
                        })),
                    ],
                },
            ],
        },
    };
});

export default defineConfig(
    {
        ignores: [
            "**/node_modules/**",
            "**/dist/**",
            "**/.astro/**",
            ".claude/**",
            ".scratchpad/**",
            ".docs/**",
            "packages/db/migrations/**",
            "**/test-results/**",
            "**/playwright-report/**",
        ],
    },
    js.configs.recommended,
    {
        files: ["**/*.{ts,tsx}"],
        // Client scripts the Astro processor pulls out of .astro files aren't in any tsconfig.
        ignores: ["**/*.astro/*.ts"],
        extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
        languageOptions: {
            parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
        },
        rules: {
            "no-console": "error",
            "no-void": "error",
            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/consistent-type-imports": "error",
            "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: false }],
            "@typescript-eslint/no-unused-vars": [
                "error",
                { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
            ],
            "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
            "@typescript-eslint/switch-exhaustiveness-check": "error",
        },
    },
    { files: ["apps/web/**/*.tsx"], ...solid },
    ...astro.configs.recommended,
    // Frontmatter and client scripts in .astro files follow the same rules as the TypeScript code.
    {
        files: ["**/*.astro", "**/*.astro/*.ts", "**/*.astro/*.js"],
        languageOptions: { parserOptions: { parser: tseslint.parser, projectService: false } },
        plugins: { "@typescript-eslint": tseslint.plugin },
        rules: {
            "no-console": "error",
            "no-void": "error",
            "@typescript-eslint/no-explicit-any": "error",
        },
    },
    {
        files: ["**/*.{js,mjs}"],
        languageOptions: { globals: { URL: "readonly", process: "readonly" } },
    },
    ...reach,
    prettier,
);
