import { e, group, serial, v } from "../build";
import type { ConformanceCase, WorkbookSetup } from "../types";

// The fixed clock reads Saturday 28 November 2026, 09:30. H1:H2 are holidays.
const book: WorkbookSetup = {
    now: "2026-11-28T09:30:00",
    sheets: [
        {
            name: "Sheet1",
            cells: {
                A1: serial(2000, 5, 15),
                A2: serial(2026, 11, 28),
                A3: "2026-03-15",
                A4: "not a date",
                H1: serial(2026, 11, 26),
                H2: serial(2026, 11, 27),
            },
        },
    ],
};

const build = group("date-build", "dates", "dates-and-times", book, "J1");
build.add("=DATE(2026,11,28)", v(serial(2026, 11, 28)));
build.add("=DATE(2026,13,1)", v(serial(2027, 1, 1)), { note: "Month 13 rolls into next year." });
build.add("=DATE(2026,1,0)", v(serial(2025, 12, 31)), {
    note: "Day 0 is the last day of the month before.",
});
build.add("=DATE(2026,2,30)", v(serial(2026, 3, 2)));
build.add("=DATE(26,1,1)", v(serial(1926, 1, 1)), {
    note: "Years 0 to 1899 are added to 1900 (DATE docs).",
});
build.add("=DATE(2026,0,1)", v(serial(2025, 12, 1)));
build.add("=DATE(10000,1,1)", e("#NUM!"), { note: "Years of 10000 or more give #NUM!." });
build.add("=DATE(1900,1,1)", v(1));
build.add("=DATE(1900,3,1)", v(61), {
    note: "Serial 60 is the fictitious 29 February 1900 kept for Lotus 1-2-3 compatibility.",
});
build.add("=DATE(2026,12,25)-DATE(2026,11,28)", v(27));
build.add("=DATE(2026,1,1)<A2", v(true));
build.add("=A2+30", v(serial(2026, 12, 28)));
build.add('=DATEVALUE("2026-11-28")', v(serial(2026, 11, 28)));
build.add("=DATEVALUE(A4)", e("#VALUE!"));
build.add("=TIME(9,30,0)", v(9.5 / 24));
build.add("=TIME(25,0,0)", v(1 / 24), { note: "Hours over 23 wrap (TIME docs)." });
build.add("=HOUR(0.75)", v(18));
build.add("=MINUTE(TIME(9,45,0))", v(45));
build.add("=A2+TIME(12,0,0)", v(serial(2026, 11, 28) + 0.5));
build.add("=TIME(17,0,0)-TIME(9,30,0)", v(7.5 / 24));
build.add("=(TIME(17,0,0)-TIME(9,30,0))*24", v(7.5));

const clock = group("date-today", "dates", "dates-and-times", book, "J1");
clock.add("=TODAY()", v(serial(2026, 11, 28)), { note: "TODAY reads the fixed clock." });
clock.add("=NOW()", v(serial(2026, 11, 28) + 9.5 / 24));
clock.add("=TODAY()+30", v(serial(2026, 12, 28)));
clock.add("=YEAR(TODAY())", v(2026));
clock.add("=MONTH(TODAY())", v(11));
clock.add("=DAY(TODAY())", v(28));
clock.add("=INT(NOW())=TODAY()", v(true));
clock.add("=DATE(2026,12,25)-TODAY()", v(27));
clock.add('=IF(DATE(2026,11,20)<TODAY(),"Overdue","Open")', v("Overdue"));

const parts = group("date-parts", "dates", "dates-and-times", book, "J1");
parts.add("=YEAR(A1)", v(2000));
parts.add("=MONTH(A1)", v(5));
parts.add("=DAY(A1)", v(15));
parts.add("=YEAR(A3)", v(2026), { note: "A date stored as text is converted." });
parts.add("=YEAR(-1)", e("#NUM!"));
parts.add("=YEAR(0)", v(1900));
parts.add("=MONTH(0)", v(1));
parts.add("=DAY(0)", v(0), { note: "Serial 0 shows as 0 January 1900." });
parts.add("=MONTH(A4)", e("#VALUE!"));
parts.add("=DAY(DATE(2028,2,29))", v(29));

const shift = group("date-shift", "dates", "dates-and-times", book, "J1");
shift.add("=EOMONTH(DATE(2026,1,15),0)", v(serial(2026, 1, 31)));
shift.add("=EOMONTH(DATE(2026,1,15),1)", v(serial(2026, 2, 28)));
shift.add("=EOMONTH(DATE(2026,1,15),-1)", v(serial(2025, 12, 31)));
shift.add("=EOMONTH(DATE(2028,2,10),0)", v(serial(2028, 2, 29)));
shift.add("=EOMONTH(DATE(2026,1,15),1.9)", v(serial(2026, 2, 28)), {
    note: "months is truncated (EOMONTH docs).",
});
shift.add("=EOMONTH(A4,1)", e("#VALUE!"));
shift.add("=EOMONTH(A2,0)+1", v(serial(2026, 12, 1)));
shift.add("=EDATE(DATE(2026,1,31),1)", v(serial(2026, 2, 28)), {
    note: "The day is clamped to the end of the shorter month.",
});
shift.add("=EDATE(DATE(2026,3,31),-1)", v(serial(2026, 2, 28)));
shift.add("=EDATE(DATE(2024,2,29),12)", v(serial(2025, 2, 28)));
shift.add('=EDATE("x",1)', e("#VALUE!"));
shift.add("=EDATE(A2,3)", v(serial(2027, 2, 28)));
shift.add("=EDATE(A1,0)", v(serial(2000, 5, 15)));

const week = group("date-week", "dates", "dates-and-times", book, "J1");
week.add("=WEEKDAY(A2)", v(7), {
    note: "28 November 2026 is a Saturday; type 1 counts Sunday as 1.",
});
week.add("=WEEKDAY(A2,2)", v(6), { note: "Type 2 counts Monday as 1." });
week.add("=WEEKDAY(A2,3)", v(5), { note: "Type 3 counts Monday as 0." });
week.add("=WEEKDAY(A2,11)", v(6));
week.add("=WEEKDAY(A2,0)", e("#NUM!"));
week.add("=WEEKDAY(DATE(2026,11,29))", v(1));
week.add("=WEEKNUM(DATE(2026,1,1))", v(1));
week.add("=WEEKNUM(A2)", v(48));
week.add("=WEEKNUM(A2,2)", v(48));
week.add("=ISOWEEKNUM(DATE(2027,1,1))", v(53), {
    note: "1 January 2027 is a Friday, so it belongs to ISO week 53 of 2026.",
});
week.add('=TEXT(A2,"dddd")', v("Saturday"));

const work = group("date-workdays", "dates", "dates-and-times", book, "J1");
work.add("=NETWORKDAYS(DATE(2026,11,2),DATE(2026,11,30))", v(21));
work.add("=NETWORKDAYS(DATE(2026,11,2),DATE(2026,11,30),H1:H2)", v(19));
work.add("=NETWORKDAYS(DATE(2026,11,30),DATE(2026,11,2))", v(-21), {
    note: "A start after the end gives a negative count.",
});
work.add("=NETWORKDAYS(DATE(2026,11,28),DATE(2026,11,29))", v(0));
work.add("=NETWORKDAYS(DATE(2026,12,1),DATE(2026,12,31),DATE(2026,12,25))", v(22));
work.add("=NETWORKDAYS(A2,A2)", v(0));
work.add("=NETWORKDAYS(DATE(2026,11,30),DATE(2026,11,30))", v(1), {
    note: "Both ends count when they are working days.",
});
work.add('=NETWORKDAYS.INTL(DATE(2026,11,2),DATE(2026,11,8),"0000011")', v(5));
work.add("=NETWORKDAYS.INTL(DATE(2026,11,2),DATE(2026,11,8),11)", v(6), {
    note: "Weekend code 11 is Sunday only.",
});
work.add("=WORKDAY(DATE(2026,11,27),1)", v(serial(2026, 11, 30)));
work.add("=WORKDAY(DATE(2026,11,25),1,H1:H2)", v(serial(2026, 11, 30)));
work.add("=WORKDAY(DATE(2026,11,30),-1)", v(serial(2026, 11, 27)));
work.add("=WORKDAY(DATE(2026,11,2),10)", v(serial(2026, 11, 16)));

const dif = group("date-datedif", "dates", "dates-and-times", book, "J1");
dif.add('=DATEDIF(A1,A2,"Y")', v(26));
dif.add('=DATEDIF(A1,A2,"M")', v(318));
dif.add('=DATEDIF(A1,A2,"D")', v(serial(2026, 11, 28) - serial(2000, 5, 15)));
dif.add('=DATEDIF(A1,A2,"YM")', v(6));
dif.add('=DATEDIF(A1,A2,"MD")', v(13));
dif.add('=DATEDIF(A1,A2,"YD")', v(197));
dif.add('=DATEDIF(A2,A1,"Y")', e("#NUM!"), { note: "A start after the end gives #NUM!." });
dif.add('=DATEDIF(A1,A2,"X")', e("#NUM!"));
dif.add('=DATEDIF(DATE(2026,1,31),DATE(2026,2,28),"M")', v(0));
dif.add('=DATEDIF(A1,TODAY(),"y")', v(26), { note: "The unit is not case-sensitive." });
dif.add("=YEARFRAC(DATE(2026,1,1),DATE(2026,7,1))", v(0.5), { note: "Basis 0 is US 30/360." });
dif.add("=YEARFRAC(DATE(2026,1,1),DATE(2026,12,31),1)", v(364 / 365));

export const dateCases: ConformanceCase[] = [
    ...build.cases,
    ...clock.cases,
    ...parts.cases,
    ...shift.cases,
    ...week.cases,
    ...work.cases,
    ...dif.cases,
];
