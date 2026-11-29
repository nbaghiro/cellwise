import type { ChoiceStep } from "@cellwise/exercises/formats/choice";
import { defineExercise } from "../../schema";

const modifier: ChoiceStep = {
    format: "choice",
    title: "Ctrl on a Mac",
    cols: 1,
    task: "Most Excel shortcuts exist on both keyboards with a different modifier key.",
    question: "On Windows, Ctrl+D fills down. What's the usual Mac version?",
    options: [
        {
            label: "Cmd+D",
            why: "Right. Most Windows shortcuts that use Ctrl use Cmd on a Mac.",
        },
        {
            label: "Option+D",
            why: "Option sits where Alt is on Windows. It doesn't stand in for Ctrl.",
        },
        {
            label: "Ctrl+Shift+D",
            why: "There's no extra Shift. The letter stays the same and only the modifier changes.",
        },
    ],
    answer: 0,
    explain:
        "Cmd takes the place of Ctrl for most shortcuts, such as Cmd+B for bold and Cmd+D to fill down. Some, such as AutoSum and editing a cell, use different keys altogether.",
    solution: [{ do: "press", key: "1" }],
};

const editKey: ChoiceStep = {
    format: "choice",
    title: "F2 on a Mac",
    cols: 1,
    question:
        "You press F2 on a Mac to edit a cell and the screen gets brighter instead. What happened?",
    options: [
        {
            label: "The function keys control the Mac by default, so hold Fn or press Ctrl+U",
            why: "Right. On many Mac keyboards the top row adjusts the screen and sound unless you hold Fn. Ctrl+U edits the cell without it.",
        },
        {
            label: "Excel for Mac has no key for editing a cell",
            why: "It does: Ctrl+U opens the active cell for editing.",
        },
        {
            label: "F2 only works in Excel for the web",
            why: "F2 edits a cell in Excel for Windows too. On a Mac the function keys need Fn first.",
        },
    ],
    answer: 0,
    explain:
        "Function key shortcuts on a Mac often need Fn. Excel for Mac also offers letter shortcuts for some of them, such as Ctrl+U to edit and Cmd+T to cycle the $ signs.",
    solution: [{ do: "press", key: "1" }],
};

const windowsOnly: ChoiceStep = {
    format: "choice",
    title: "Windows only",
    cols: 2,
    question: "Which of these works only in Excel for Windows?",
    options: [
        {
            label: "Fill down",
            why: "Both have it: Ctrl+D on Windows, Cmd+D on a Mac.",
        },
        {
            label: "AutoSum",
            why: "Both have it: Alt+= on Windows, Cmd+Shift+T on a Mac.",
        },
        {
            label: "KeyTips (Alt, then letters)",
            why: "Right. Pressing Alt to show letters on the ribbon is a Windows feature.",
        },
        {
            label: "Bold",
            why: "Both have it: Ctrl+B on Windows, Cmd+B on a Mac.",
        },
    ],
    answer: 2,
    explain:
        "KeyTips reach any ribbon command in a few letters, but only on Windows. On a Mac, use the menu bar or the shortcut for the command.",
    solution: [{ do: "press", key: "3" }],
};

const browserKeys: ChoiceStep = {
    format: "choice",
    title: "Shortcuts in a browser",
    cols: 1,
    question:
        "In Excel for the web, you press Ctrl+W expecting Excel to act on it, and the browser tab closes. Why?",
    options: [
        {
            label: "Excel for the web turns keyboard shortcuts off",
            why: "Most shortcuts work in Excel for the web. Only the ones the browser keeps never reach the page.",
        },
        {
            label: "The browser handles some shortcuts before the page sees them",
            why: "Right. Keys such as Ctrl+W, Ctrl+T and Ctrl+N belong to the browser, so the page never receives them.",
        },
        {
            label: "The shortcut is different on the web",
            why: "The keys are the same. The browser takes them first.",
        },
    ],
    answer: 1,
    explain:
        "Browsers keep a few shortcuts for themselves. That's why the drills here show those keys for reference and ask you to practise them in Excel.",
    solution: [{ do: "press", key: "2" }],
};

export default defineExercise({
    slug: "mac-and-windows",
    title: "Mac and Windows",
    description: "The shortcuts that change between a Mac and a Windows keyboard.",
    level: "stretch",
    minutes: 5,
    icon: "arrow-left-right",
    access: "pro",
    format: "choice",
    steps: [modifier, editKey, windowsOnly, browserKeys],
});
