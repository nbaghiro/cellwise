import { iconParts } from "@cellwise/brand";
import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { account, displayName, library } from "../state";
import { PROFILE } from "../testids";
import { Svg } from "../ui/svg";
import { Toast, toast } from "../ui/toast";
import { fullDate } from "./me-dates";
import { ByUnit, Pinned, ProfileHead, RecentBadges } from "./profile-parts";
import { Settings } from "./settings";
import "./me.css";

function ShareLink(props: { handle: string }) {
    const url = () => `${window.location.origin}/u/${props.handle}`;
    const copy = () => {
        navigator.clipboard
            .writeText(url())
            .then(() => {
                toast("Link copied.");
            })
            .catch(() => {
                toast(`The link couldn't be copied. It's ${url()}`);
            });
    };
    return (
        <button
            type="button"
            class="me-share"
            data-testid={PROFILE.shareLink}
            title="Copy the link to your public profile"
            onClick={copy}
        >
            <Svg parts={iconParts("link")} />
            <span class="mono">{url()}</span>
            <span class="me-share-copy">Copy link</span>
        </button>
    );
}

export function Profile() {
    return (
        <div class="me-page me-prof" data-testid={PROFILE.root}>
            <ProfileHead view={library()} name={displayName()}>
                <Show
                    when={account()}
                    fallback={<span class="muted">Your badges are saved in this browser.</span>}
                >
                    {(user) => (
                        <>
                            <span class="muted" data-testid={PROFILE.handle}>
                                {user().handle ? `@${user().handle ?? ""}. ` : ""}Joined{" "}
                                {fullDate(user().createdAt)}.
                            </span>
                            <Show when={user().handle}>
                                {(handle) => <ShareLink handle={handle()} />}
                            </Show>
                        </>
                    )}
                </Show>
            </ProfileHead>

            <Pinned
                view={library()}
                empty={
                    <p class="muted">
                        Nothing pinned yet. Your course, unit and latest exercise badges show here.
                        Pick any exercise in the <A href="/">library</A> to start.
                    </p>
                }
            />
            <ByUnit view={library()} links={true} />
            <RecentBadges view={library()} />
            <Settings />
            <Toast />
        </div>
    );
}
