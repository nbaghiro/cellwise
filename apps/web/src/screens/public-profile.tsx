// The public page by handle: a name and badges, and nothing else about the account. Anyone can open
// it, so it sits outside the app's gate in a plain frame of its own.
import { markParts } from "@cellwise/brand";
import { A, useParams } from "@solidjs/router";
import { createEffect, createResource, Match, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { isApiError, request } from "../lib/api";
import { SITE_LINKS } from "../lib/site";
import { OUTLINE } from "../state";
import { ACCOUNT, SHELL } from "../testids";
import { Svg } from "../ui/svg";
import { NotFound } from "./not-found";
import { ByUnit, Pinned, ProfileHead, RecentBadges } from "./profile-parts";
import { parsePublicProfile } from "./public-profile-data";
import type { PublicProfileData } from "./public-profile-data";
import "../shell/shell.css";
import "./me.css";

type Loaded =
    { state: "found"; profile: PublicProfileData } | { state: "missing" } | { state: "failed" };

async function load(handle: string): Promise<Loaded> {
    try {
        const profile = await request(`/profiles/${encodeURIComponent(handle)}`, {
            schema: { parse: (value: unknown) => parsePublicProfile(value, OUTLINE) },
        });
        return { state: "found", profile };
    } catch (e) {
        if (isApiError(e) && e.status === 404) return { state: "missing" };
        return { state: "failed" };
    }
}

function PublicFrame(props: { children: JSX.Element }) {
    createEffect(() => {
        document.title = "Profile · Cellwise";
    });
    return (
        <div class="pub">
            <header class="topbar">
                <a class="brand" href={SITE_LINKS.home}>
                    <Svg parts={markParts({ size: "26px" })} />
                    <span>Cellwise</span>
                </a>
                <div class="sp" />
                <A class="pub-open" href="/">
                    Open Cellwise
                </A>
            </header>
            <main id="main" class="screen" data-testid={SHELL.screen} data-screen="public-profile">
                {props.children}
            </main>
        </div>
    );
}

export function PublicProfile() {
    return (
        <PublicFrame>
            <PublicProfileBody />
        </PublicFrame>
    );
}

function PublicProfileBody() {
    const params = useParams<{ handle: string }>();
    const [answer, { refetch }] = createResource(() => params.handle.toLowerCase(), load);
    const found = () => {
        const a = answer();
        return a?.state === "found" ? a.profile : null;
    };
    const retry = () => {
        Promise.resolve(refetch()).catch(() => undefined);
    };

    return (
        <Switch fallback={<div class="me-page" aria-busy="true" />}>
            <Match when={answer()?.state === "missing"}>
                <NotFound />
            </Match>
            <Match when={answer()?.state === "failed"}>
                <div class="me-page">
                    <h1>Profile</h1>
                    <p class="muted">This profile couldn't be loaded.</p>
                    <p>
                        <button type="button" class="me-btn" onClick={retry}>
                            Try again
                        </button>
                    </p>
                </div>
            </Match>
            <Match when={found()}>
                {(profile) => (
                    <div class="me-page me-prof" data-testid={ACCOUNT.publicProfile}>
                        <ProfileHead view={profile().view} name={profile().name}>
                            <span class="muted">@{profile().handle}</span>
                        </ProfileHead>
                        <Pinned view={profile().view} empty={<p class="muted">No badges yet.</p>} />
                        <ByUnit view={profile().view} links={false} />
                        <RecentBadges view={profile().view} />
                    </div>
                )}
            </Match>
        </Switch>
    );
}
