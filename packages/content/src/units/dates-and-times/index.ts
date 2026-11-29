// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import ageAndTenure from "./age-and-tenure";
import buildingDates from "./building-dates";
import caseStaffRota from "./case-staff-rota";
import dateFunctions from "./date-functions";
import datesStoredAsText from "./dates-stored-as-text";
import dueDatesAndOverdue from "./due-dates-and-overdue";
import timesAndDurations from "./times-and-durations";
import todayAndNow from "./today-and-now";
import weekdayAndWeeknum from "./weekday-and-weeknum";
import workingDays from "./working-days";

export const exercises: readonly ExerciseEntry[] = [
    buildingDates,
    todayAndNow,
    dateFunctions,
    workingDays,
    weekdayAndWeeknum,
    ageAndTenure,
    timesAndDurations,
    datesStoredAsText,
    dueDatesAndOverdue,
    caseStaffRota,
];
