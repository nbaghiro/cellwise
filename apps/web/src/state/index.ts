// What the screens read and change: the catalogue joined with the account's progress, settings and
// the plan.
export {
    badgeCount,
    findCourseView,
    findExerciseView,
    findUnitView,
    finishExercise,
    library,
    openExercise,
} from "./catalog";
export { nextInUnit } from "./catalog-view";
export { OUTLINE } from "./outline";
export type {
    BadgeTally,
    CourseRef,
    CourseView,
    ExerciseView,
    FinishResult,
    ItemState,
    LibraryView,
    RetiredBadge,
    Tally,
    UnitView,
} from "./catalog-view";
export { account, isLocked, plan, setAccount, setPlanGate, signedIn, trialDaysLeft } from "./plan";
export {
    currentSync,
    progress,
    progressLoaded,
    refreshFromSync,
    replaceProgress,
    useSync,
} from "./progress";
export { emptyProgress, fromRecords, mergeProgress } from "./progress-model";
export type { Completion, Progress } from "./progress-model";
export {
    applyAccountSettings,
    clearAccountSettings,
    detectedKeyboard,
    displayName,
    initials,
    keyboard,
    name,
    setKeyboard,
    setName,
} from "./settings";
export { setStepStripOpen, stepStripOpen } from "./ui";
