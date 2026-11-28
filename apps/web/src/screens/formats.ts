// Each format's label and icon for exercise tables, without loading the formats themselves.
// formats.test.ts keeps this in step with the definitions in packages/exercises.

export interface FormatInfo {
    readonly label: string;
    readonly icon: string;
}

export const FORMAT_INFO: Readonly<Record<string, FormatInfo>> = {
    assemble: { label: "Assemble", icon: "puzzle" },
    case: { label: "Case", icon: "castle" },
    challenge: { label: "Formula challenge", icon: "flask-conical" },
    chart: { label: "Chart it", icon: "chart-column" },
    choice: { label: "Choice", icon: "list-checks" },
    clean: { label: "Clean the data", icon: "eraser" },
    concept: { label: "Concept", icon: "lightbulb" },
    drill: { label: "Shortcut drill", icon: "keyboard" },
    "exam-task": { label: "Exam task", icon: "clipboard-check" },
    explore: { label: "Explore", icon: "sliders-horizontal" },
    fix: { label: "Fix the sheet", icon: "wrench" },
    format: { label: "Format to match", icon: "paintbrush" },
    guided: { label: "Guided build", icon: "footprints" },
    pivot: { label: "Pivot it", icon: "table-2" },
    predict: { label: "Predict", icon: "eye" },
    run: { label: "Task run", icon: "timer" },
};

export const formatInfo = (id: string): FormatInfo =>
    FORMAT_INFO[id] ?? { label: id, icon: "square" };
