// What the screens read and change: the catalogue joined with progress, settings, the plan and the
// storage notice.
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
export { STORAGE_NOTICE, storageUnsaved } from "./notice";
export {
    account,
    isLocked,
    plan,
    setAccount,
    setPlanGate,
    setPlanUnknown,
    signedIn,
    trialDaysLeft,
} from "./plan";
export {
    clearLocalProgress,
    currentSync,
    mergeIntoProgress,
    progress,
    refreshFromSync,
    replaceProgress,
    useSync,
} from "./progress";
export { emptyProgress, fromRecords, mergeProgress, toRecords } from "./progress-model";
export type { Completion, Progress } from "./progress-model";
export {
    applyAccountSettings,
    detectedKeyboard,
    displayName,
    initials,
    keyboard,
    name,
    reloadLocalSettings,
    setKeyboard,
    setName,
    storedKeyboard,
} from "./settings";
export { setStepStripOpen, stepStripOpen } from "./ui";
