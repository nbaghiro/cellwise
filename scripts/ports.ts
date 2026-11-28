// Every host port Cellwise uses. Sibling projects run on this machine at the same time and each has
// its own block, so anything new goes here and stays inside this range. `pnpm ports:audit` compares
// this list with sibling repos and what's listening now.
export const PORT_RANGE = { first: 8142, last: 8149 } as const;

export const PORTS = {
    web: 8142,
    api: 8143,
    site: 8144,
    postgres: 8145,
    scratchpad: 8146,
    drizzleStudio: 8147,
    /** The e2e suite's production builds: `vite preview` and `astro preview`. */
    e2eWebPreview: 8148,
    e2eSitePreview: 8149,
} as const;
