// Where each surface runs. A CELLWISE_*_URL points the suite at something already running, such as a
// staging deploy. Otherwise the suite starts the servers itself on the usual ports, or moved by
// CELLWISE_PORT_BASE for runs from a worktree: every port keeps its offset from 8142, so the web app,
// API and site take base to base + 2, the scratchpad base + 4 and the two preview servers base + 6
// and base + 7.
const env = process.env;
const base = env["CELLWISE_PORT_BASE"] ? Number(env["CELLWISE_PORT_BASE"]) : null;

/** The usual ports, from scripts/ports.ts. */
export const DEFAULT_PORTS = {
    web: 8142,
    api: 8143,
    site: 8144,
    scratchpad: 8146,
    webPreview: 8148,
    sitePreview: 8149,
} as const;

type Name = keyof typeof DEFAULT_PORTS;

const moved = (port: number) => (base === null ? port : base + (port - DEFAULT_PORTS.web));

export const PORTS = Object.fromEntries(
    Object.entries(DEFAULT_PORTS).map(([name, port]) => [name, moved(port)]),
) as Record<Name, number>;

const local = (name: Name) => `http://localhost:${String(PORTS[name])}`;

export const URLS = {
    web: env["CELLWISE_WEB_URL"] ?? local("web"),
    api: env["CELLWISE_API_URL"] ?? local("api"),
    site: env["CELLWISE_SITE_URL"] ?? local("site"),
    /** The production build of the web app, served by `vite preview`. */
    webPreview: env["CELLWISE_WEB_PREVIEW_URL"] ?? local("webPreview"),
    /** The production build of the site, served by `astro preview`. */
    sitePreview: env["CELLWISE_SITE_PREVIEW_URL"] ?? local("sitePreview"),
    scratchpad: env["CELLWISE_SCRATCHPAD_URL"] ?? local("scratchpad"),
} as const;

/** Where the web app's server sends /api and /health: the API under test. */
export const API_TARGET = env["CELLWISE_API_URL"] ?? `http://127.0.0.1:${String(PORTS.api)}`;

/** True when the suite starts this surface itself, rather than testing one already running. */
export const startsLocally = {
    web: !env["CELLWISE_WEB_URL"],
    api: !env["CELLWISE_API_URL"],
    site: !env["CELLWISE_SITE_URL"],
    webPreview: !env["CELLWISE_WEB_PREVIEW_URL"],
    sitePreview: !env["CELLWISE_SITE_PREVIEW_URL"],
    /** The design references are only needed to attach them beside snapshots. */
    scratchpad: !env["CELLWISE_SCRATCHPAD_URL"] && env["CELLWISE_E2E_REFERENCES"] === "1",
} as const;

/** True when design references can be attached to the report. */
export const referencesOn = Boolean(env["CELLWISE_SCRATCHPAD_URL"]) || startsLocally.scratchpad;

/**
 * Reusing a server already on the port is opt-in, so a `pnpm dev` from another branch or worktree is
 * never tested by accident.
 */
export const reuseServers = env["CELLWISE_E2E_REUSE"] === "1";
