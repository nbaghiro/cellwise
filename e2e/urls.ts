// Where each surface runs. A CELLWISE_*_URL points the suite at something already running, such as a
// staging deploy. Otherwise the dev servers start on the usual ports, or from CELLWISE_PORT_BASE
// (base, base + 1, base + 2) when running from a worktree.
const env = process.env;
const base = env["CELLWISE_PORT_BASE"] ? Number(env["CELLWISE_PORT_BASE"]) : null;

export const PORTS = {
    web: base ?? 8142,
    api: base === null ? 8143 : base + 1,
    site: base === null ? 8144 : base + 2,
} as const;

export const URLS = {
    web: env["CELLWISE_WEB_URL"] ?? `http://localhost:${String(PORTS.web)}`,
    api: env["CELLWISE_API_URL"] ?? `http://localhost:${String(PORTS.api)}`,
    site: env["CELLWISE_SITE_URL"] ?? `http://localhost:${String(PORTS.site)}`,
} as const;

/** True when the suite starts this surface itself, rather than testing one already running. */
export const startsLocally = {
    web: !env["CELLWISE_WEB_URL"],
    api: !env["CELLWISE_API_URL"],
    site: !env["CELLWISE_SITE_URL"],
} as const;
