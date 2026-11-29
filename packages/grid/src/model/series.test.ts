import { describe, expect, it } from "vitest";
import { continueSeries } from "./series";

describe("the fill handle's series", () => {
    it("continues months, weekdays and numbered text in the case they were typed", () => {
        expect(continueSeries(["Jan"], 3)).toEqual(["Feb", "Mar", "Apr"]);
        expect(continueSeries(["Nov"], 3)).toEqual(["Dec", "Jan", "Feb"]);
        expect(continueSeries(["MONDAY"], 2)).toEqual(["TUESDAY", "WEDNESDAY"]);
        expect(continueSeries(["Q1"], 3)).toEqual(["Q2", "Q3", "Q4"]);
        expect(continueSeries(["Week 2", "Week 4"], 2)).toEqual(["Week 6", "Week 8"]);
    });

    it("steps numbers from two or more, and dates from one", () => {
        expect(continueSeries(["1", "2"], 4)).toEqual(["3", "4", "5", "6"]);
        expect(continueSeries(["10", "15", "20"], 2)).toEqual(["25", "30"]);
        expect(continueSeries(["46027"], 2, true)).toEqual(["46028", "46029"]);
    });

    it("leaves a single number, formulas and plain text to be copied", () => {
        expect(continueSeries(["5"], 3)).toBeNull();
        expect(continueSeries(["=A1"], 3)).toBeNull();
        expect(continueSeries(["North"], 3)).toBeNull();
        expect(continueSeries(["1", "2", "4"], 2)).toBeNull();
    });
});
