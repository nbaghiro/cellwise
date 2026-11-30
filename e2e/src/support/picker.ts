// The accounts the e2e web server lists in its VITE_DEMO_ACCOUNTS, one per project that runs the
// picker journeys, so projects running at once never share an account.
export const PICKER_PROJECTS = ["web", "web-webkit"] as const;

export const PICKER_PASSWORD = "picker-pass-1";

export const PICKER_ACCOUNTS = PICKER_PROJECTS.map((project) => ({
    label: `Picker ${project}`,
    email: `picker.${project}@e2e.cellwise.test`,
    password: PICKER_PASSWORD,
}));

export function pickerAccountFor(project: string): (typeof PICKER_ACCOUNTS)[number] {
    const found = PICKER_ACCOUNTS.find((a) => a.label === `Picker ${project}`);
    if (!found) throw new Error(`No picker account for ${project}`);
    return found;
}
