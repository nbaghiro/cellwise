// Full dates on the profile and in settings, such as "2 September 2026", day first as the app
// writes every date.
export const fullDate = (iso: string): string =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
