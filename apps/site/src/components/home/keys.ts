// Keys and hints for the bento, for a Mac or a Windows keyboard. Rendered on the server for Windows
// and again in the browser once the platform is known.

export type Row = readonly [keys: readonly string[], label: string];

export const isMac = (): boolean => navigator.platform.includes("Mac");

export const combo = (keys: readonly string[]): string =>
    `<span class="combo">${keys.map((k) => `<span class="kbd">${k}</span>`).join('<span class="plus">+</span>')}</span>`;

export const keyRows = (mac: boolean): Row[] => [
    [mac ? ["Cmd", "D"] : ["Ctrl", "D"], "Fill down"],
    [mac ? ["Cmd", "T"] : ["F4"], "Lock a reference"],
    [mac ? ["Cmd", "Shift", "T"] : ["Alt", "="], "AutoSum"],
];

export const osRows = (mac: boolean): Row[] => [
    [mac ? ["Cmd", "D"] : ["Ctrl", "D"], "Fill down"],
    [mac ? ["Ctrl", "U"] : ["F2"], "Edit the cell"],
];

export const hintSteps = (mac: boolean): string =>
    [
        ["1", "Nudge", "The rate is in one cell. Every row should read that same cell."],
        [
            "2",
            "More specific",
            `Type <code>=D2*G1</code>, then press ${mac ? "Cmd+T" : "F4"} so it reads <code>$G$1</code>.`,
        ],
        ["3", "The answer", "<code>=D2*$G$1</code> in E2, then fill down to E6."],
    ]
        .map(
            ([n, title, text]) =>
                `<div class="hint"><em>${n ?? ""}</em><div><b>${title ?? ""}</b>${text ?? ""}</div></div>`,
        )
        .join("");
